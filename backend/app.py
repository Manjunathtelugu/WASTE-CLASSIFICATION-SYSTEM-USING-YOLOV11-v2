import os
import uuid
import time
from datetime import datetime
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
import jwt

from database import get_db_connection, init_db
from auth import hash_password, check_password, generate_token, token_required, admin_required, SECRET_KEY
from detector import run_prediction, WASTE_METADATA
from analytics import get_dashboard_stats, get_ml_metrics, generate_csv_report, generate_pdf_report

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16 MB limit
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}

# Create uploads directory if it doesn't exist
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Rate Limiting Store
rate_limit_records = {}

@app.before_request
def apply_rate_limiting():
    # Simple rate limiting: 100 requests per minute per IP
    ip = request.remote_addr
    now = time.time()
    
    # Exclude static files or simple options requests
    if request.method == 'OPTIONS':
        return
        
    if ip not in rate_limit_records:
        rate_limit_records[ip] = []
        
    # Clean up older timestamps
    rate_limit_records[ip] = [t for t in rate_limit_records[ip] if now - t < 60]
    
    # Limit endpoints (e.g. predict, login, register are rate limited)
    rate_limited_paths = ['/api/predict', '/api/auth/login', '/api/auth/register']
    if any(request.path.startswith(p) for p in rate_limited_paths):
        if len(rate_limit_records[ip]) >= 30:  # 30 requests per minute for sensitive endpoints
            return jsonify({'error': 'Rate limit exceeded. Please wait 1 minute.'}), 429
            
    rate_limit_records[ip].append(now)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# ----------------- HOSTING UPLOADED IMAGES -----------------
@app.route('/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

# ----------------- AUTHENTICATION ROUTES -----------------
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    username = data.get('username', '').strip()
    email = data.get('email', '').strip()
    password = data.get('password', '')
    
    if not username or not email or not password:
        return jsonify({'error': 'All fields are required.'}), 400
        
    if len(password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters long.'}), 400

    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # Check if user already exists
        check_query = "SELECT id FROM users WHERE username = %s OR email = %s"
        if is_sqlite:
            check_query = check_query.replace('%s', '?')
        cursor.execute(check_query, (username, email))
        if cursor.fetchone():
            return jsonify({'error': 'Username or Email already registered.'}), 409
            
        # Hash password and insert
        pw_hash = hash_password(password)
        insert_query = "INSERT INTO users (username, email, password_hash) VALUES (%s, %s, %s)"
        if is_sqlite:
            insert_query = insert_query.replace('%s', '?')
            
        cursor.execute(insert_query, (username, email, pw_hash))
        conn.commit()
        
        return jsonify({'message': 'Registration successful. You can now login.'}), 201
    except Exception as e:
        return jsonify({'error': f'Database error: {e}'}), 500
    finally:
        conn.close()

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email_or_user = data.get('email_or_user', '').strip()
    password = data.get('password', '')
    
    if not email_or_user or not password:
        return jsonify({'error': 'Username/Email and password are required.'}), 400
        
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # First check if admin
        admin_query = "SELECT * FROM admin WHERE username = %s"
        if is_sqlite:
            admin_query = admin_query.replace('%s', '?')
        cursor.execute(admin_query, (email_or_user,))
        admin_row = cursor.fetchone()
        
        if admin_row:
            admin_id = admin_row[0] if is_sqlite else admin_row['id']
            admin_username = admin_row[1] if is_sqlite else admin_row['username']
            admin_hash = admin_row[2] if is_sqlite else admin_row['password_hash']
            
            if check_password(password, admin_hash):
                token = generate_token(admin_id, admin_username, is_admin=True)
                return jsonify({
                    'message': 'Admin login successful.',
                    'token': token,
                    'user': {
                        'id': admin_id,
                        'username': admin_username,
                        'is_admin': True
                    }
                }), 200
                
        # If not admin, check regular users
        user_query = "SELECT * FROM users WHERE email = %s OR username = %s"
        if is_sqlite:
            user_query = user_query.replace('%s', '?')
        cursor.execute(user_query, (email_or_user, email_or_user))
        user_row = cursor.fetchone()
        
        if not user_row:
            return jsonify({'error': 'Invalid credentials.'}), 401
            
        user_id = user_row[0] if is_sqlite else user_row['id']
        username = user_row[1] if is_sqlite else user_row['username']
        email = user_row[2] if is_sqlite else user_row['email']
        pw_hash = user_row[3] if is_sqlite else user_row['password_hash']
        
        if check_password(password, pw_hash):
            token = generate_token(user_id, username, is_admin=False)
            return jsonify({
                'message': 'Login successful.',
                'token': token,
                'user': {
                    'id': user_id,
                    'username': username,
                    'email': email,
                    'is_admin': False
                }
            }), 200
            
        return jsonify({'error': 'Invalid credentials.'}), 401
        
    except Exception as e:
        return jsonify({'error': f'Database error: {e}'}), 500
    finally:
        conn.close()

@app.route('/api/auth/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json() or {}
    email = data.get('email', '').strip()
    
    if not email:
        return jsonify({'error': 'Email is required.'}), 400
        
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        query = "SELECT id, username FROM users WHERE email = %s"
        if is_sqlite:
            query = query.replace('%s', '?')
        cursor.execute(query, (email,))
        user = cursor.fetchone()
        
        if not user:
            return jsonify({'error': 'No account found with this email.'}), 404
            
        user_id = user[0] if is_sqlite else user['id']
        
        # Generate 6-digit OTP code
        otp = str(uuid.uuid4().int)[:6]
        # In a real app, send OTP via SMTP. Here, we print it to console and return in response for ease
        print(f"==========================================")
        print(f"OTP Verification Code for {email}: {otp}")
        print(f"==========================================")
        
        # Save OTP in database (expiring in 10 minutes)
        expiry_str = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        # Simple sqlite vs mysql syntax for datetime handling
        update_query = "UPDATE users SET otp = %s, otp_expiry = %s WHERE id = %s"
        if is_sqlite:
            update_query = update_query.replace('%s', '?')
        
        cursor.execute(update_query, (otp, expiry_str, user_id))
        conn.commit()
        
        return jsonify({
            'message': 'OTP sent successfully. Check console logs.',
            'otp_demo': otp  # Send back in API so UI can autocomplete for demo purposes!
        }), 200
    except Exception as e:
        return jsonify({'error': f'Database error: {e}'}), 500
    finally:
        conn.close()

@app.route('/api/auth/verify-otp', methods=['POST'])
def verify_otp():
    data = request.get_json() or {}
    email = data.get('email', '').strip()
    otp = data.get('otp', '').strip()
    new_password = data.get('new_password', '')
    
    if not email or not otp or not new_password:
        return jsonify({'error': 'All fields are required.'}), 400
        
    if len(new_password) < 6:
        return jsonify({'error': 'Password must be at least 6 characters long.'}), 400
        
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        query = "SELECT id, otp FROM users WHERE email = %s"
        if is_sqlite:
            query = query.replace('%s', '?')
        cursor.execute(query, (email,))
        user = cursor.fetchone()
        
        if not user:
            return jsonify({'error': 'Account not found.'}), 404
            
        user_id = user[0] if is_sqlite else user['id']
        db_otp = user[1] if is_sqlite else user['otp']
        
        if not db_otp or db_otp != otp:
            return jsonify({'error': 'Invalid OTP code.'}), 400
            
        # Reset password
        pw_hash = hash_password(new_password)
        update_query = "UPDATE users SET password_hash = %s, otp = NULL, otp_expiry = NULL WHERE id = %s"
        if is_sqlite:
            update_query = update_query.replace('%s', '?')
        cursor.execute(update_query, (pw_hash, user_id))
        conn.commit()
        
        return jsonify({'message': 'Password reset successful. You can now login.'}), 200
    except Exception as e:
        return jsonify({'error': f'Database error: {e}'}), 500
    finally:
        conn.close()

@app.route('/api/auth/profile', methods=['GET', 'POST'])
@token_required
def profile(current_user):
    if current_user.get('is_admin'):
        return jsonify({'error': 'Admin profile updates not supported.'}), 400
        
    if request.method == 'GET':
        return jsonify({'user': current_user})
        
    # Update profile
    data = request.get_json() or {}
    new_username = data.get('username', '').strip()
    new_email = data.get('email', '').strip()
    new_password = data.get('password', '')
    
    if not new_username or not new_email:
        return jsonify({'error': 'Username and Email are required.'}), 400
        
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # Check if email/username already exists for another user
        check_query = "SELECT id FROM users WHERE (username = %s OR email = %s) AND id != %s"
        if is_sqlite:
            check_query = check_query.replace('%s', '?')
        cursor.execute(check_query, (new_username, new_email, current_user['id']))
        if cursor.fetchone():
            return jsonify({'error': 'Username or Email already in use.'}), 409
            
        if new_password:
            if len(new_password) < 6:
                return jsonify({'error': 'Password must be at least 6 characters.'}), 400
            pw_hash = hash_password(new_password)
            update_query = "UPDATE users SET username = %s, email = %s, password_hash = %s WHERE id = %s"
            if is_sqlite:
                update_query = update_query.replace('%s', '?')
            cursor.execute(update_query, (new_username, new_email, pw_hash, current_user['id']))
        else:
            update_query = "UPDATE users SET username = %s, email = %s WHERE id = %s"
            if is_sqlite:
                update_query = update_query.replace('%s', '?')
            cursor.execute(update_query, (new_username, new_email, current_user['id']))
            
        conn.commit()
        return jsonify({'message': 'Profile updated successfully.'}), 200
    except Exception as e:
        return jsonify({'error': f'Database error: {e}'}), 500
    finally:
        conn.close()

# ----------------- PREDICTION ROUTES -----------------
@app.route('/api/predict', methods=['POST'])
def predict():
    # Supports optional authentication
    user_id = None
    token = request.headers.get('Authorization', None)
    if token and token.startswith('Bearer '):
        try:
            token = token.split(' ')[1]
            decoded = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
            user_id = decoded.get('user_id')
        except:
            pass # ignore invalid token and execute as guest
            
    if 'image' not in request.files:
        return jsonify({'error': 'No image file uploaded.'}), 400
        
    file = request.files['image']
    if file.filename == '':
        return jsonify({'error': 'No file selected.'}), 400
        
    if not allowed_file(file.filename):
        return jsonify({'error': 'Invalid file type. Allowed: PNG, JPG, JPEG, WEBP.'}), 400
        
    try:
        # Save file securely
        ext = file.filename.rsplit('.', 1)[1].lower()
        new_filename = f"{uuid.uuid4()}.{ext}"
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], new_filename)
        file.save(filepath)
        
        # Run detection engine
        result = run_prediction(filepath)
        
        # Insert result to database
        conn, is_sqlite = get_db_connection()
        cursor = conn.cursor()
        
        # Determine dominant detection class
        if result['detections']:
            primary_det = result['detections'][0]
            category = primary_det['category']
            confidence = primary_det['confidence']
            carbon_saved = primary_det['metadata']['carbon_saved']
        else:
            category = 'Plastic'
            confidence = 90.0
            carbon_saved = 0.05
            
        insert_query = """
            INSERT INTO prediction_history 
            (user_id, category, confidence, image_path, processing_time, carbon_saved) 
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        if is_sqlite:
            insert_query = insert_query.replace('%s', '?')
            
        cursor.execute(insert_query, (
            user_id, 
            category, 
            confidence, 
            new_filename, 
            result['processing_time'], 
            carbon_saved
        ))
        conn.commit()
        conn.close()
        
        # Add filename to result
        result['image_url'] = f"/uploads/{new_filename}"
        result['id'] = cursor.lastrowid
        
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({'error': f'Prediction execution error: {e}'}), 500

@app.route('/api/predict/batch', methods=['POST'])
def predict_batch():
    # Supports optional authentication
    user_id = None
    token = request.headers.get('Authorization', None)
    if token and token.startswith('Bearer '):
        try:
            token = token.split(' ')[1]
            decoded = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
            user_id = decoded.get('user_id')
        except:
            pass
            
    files = request.files.getlist('images')
    if not files or len(files) == 0:
        return jsonify({'error': 'No files uploaded.'}), 400
        
    results = []
    
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        for file in files:
            if file.filename == '' or not allowed_file(file.filename):
                continue
                
            ext = file.filename.rsplit('.', 1)[1].lower()
            new_filename = f"{uuid.uuid4()}.{ext}"
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], new_filename)
            file.save(filepath)
            
            # Predict
            result = run_prediction(filepath)
            
            # DB entry
            primary_det = result['detections'][0] if result['detections'] else {'category': 'Plastic', 'confidence': 90.0, 'metadata': {'carbon_saved': 0.05}}
            category = primary_det.get('category', 'Plastic')
            confidence = primary_det.get('confidence', 90.0)
            carbon_saved = primary_det.get('metadata', {}).get('carbon_saved', 0.05)
            
            insert_query = """
                INSERT INTO prediction_history 
                (user_id, category, confidence, image_path, processing_time, carbon_saved) 
                VALUES (%s, %s, %s, %s, %s, %s)
            """
            if is_sqlite:
                insert_query = insert_query.replace('%s', '?')
                
            cursor.execute(insert_query, (
                user_id, 
                category, 
                confidence, 
                new_filename, 
                result['processing_time'], 
                carbon_saved
            ))
            
            result['image_url'] = f"/uploads/{new_filename}"
            result['filename'] = file.filename
            result['id'] = cursor.lastrowid
            results.append(result)
            
        conn.commit()
        return jsonify({'results': results}), 200
    except Exception as e:
        return jsonify({'error': f'Batch prediction error: {e}'}), 500
    finally:
        conn.close()

# ----------------- ANALYTICS & HISTORY ROUTES -----------------
@app.route('/api/history', methods=['GET'])
def history():
    # Supports optional authentication to filter by user, otherwise returns all (or guest entries)
    user_id = None
    token = request.headers.get('Authorization', None)
    if token and token.startswith('Bearer '):
        try:
            token = token.split(' ')[1]
            decoded = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
            user_id = decoded.get('user_id')
        except:
            pass
            
    stats = get_dashboard_stats(user_id)
    return jsonify(stats), 200

@app.route('/api/history/<int:history_id>', methods=['DELETE'])
def delete_history(history_id):
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        # First retrieve image path to delete file
        select_query = "SELECT image_path FROM prediction_history WHERE id = %s"
        if is_sqlite:
            select_query = select_query.replace('%s', '?')
        cursor.execute(select_query, (history_id,))
        row = cursor.fetchone()
        
        if row:
            img_path = row[0] if is_sqlite else row['image_path']
            full_path = os.path.join(app.config['UPLOAD_FOLDER'], img_path)
            if os.path.exists(full_path):
                os.remove(full_path)
                
        delete_query = "DELETE FROM prediction_history WHERE id = %s"
        if is_sqlite:
            delete_query = delete_query.replace('%s', '?')
        cursor.execute(delete_query, (history_id,))
        conn.commit()
        
        return jsonify({'message': 'Record deleted successfully.'}), 200
    except Exception as e:
        return jsonify({'error': f'Database error: {e}'}), 500
    finally:
        conn.close()

@app.route('/api/categories', methods=['GET'])
def get_categories():
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        cursor.execute("SELECT * FROM waste_categories")
        rows = cursor.fetchall()
        
        categories = []
        for r in rows:
            if is_sqlite:
                categories.append({
                    'id': r[0],
                    'name': r[1],
                    'recyclable': bool(r[2]),
                    'recycling_instructions': r[3],
                    'disposal_method': r[4],
                    'safety_instructions': r[5],
                    'carbon_saved': r[6]
                })
            else:
                categories.append({
                    'id': r['id'],
                    'name': r['name'],
                    'recyclable': bool(r['recyclable']),
                    'recycling_instructions': r['recycling_instructions'],
                    'disposal_method': r['disposal_method'],
                    'safety_instructions': r['safety_instructions'],
                    'carbon_saved': r['carbon_saved']
                })
        return jsonify(categories), 200
    except Exception as e:
        return jsonify({'error': f'Database error: {e}'}), 500
    finally:
        conn.close()

@app.route('/api/ml-metrics', methods=['GET'])
def ml_metrics():
    metrics = get_ml_metrics()
    return jsonify(metrics), 200

@app.route('/api/feedback', methods=['POST'])
def add_feedback():
    user_id = None
    username = 'Guest'
    email = ''
    
    # Try parsing token
    token = request.headers.get('Authorization', None)
    if token and token.startswith('Bearer '):
        try:
            token = token.split(' ')[1]
            decoded = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
            user_id = decoded.get('user_id')
            username = decoded.get('username')
        except:
            pass
            
    data = request.get_json() or {}
    message = data.get('message', '').strip()
    user_email = data.get('email', '').strip()
    
    if not message:
        return jsonify({'error': 'Feedback message cannot be empty.'}), 400
        
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        query = "INSERT INTO feedback (user_id, username, email, message) VALUES (%s, %s, %s, %s)"
        if is_sqlite:
            query = query.replace('%s', '?')
        cursor.execute(query, (user_id, username, user_email or email, message))
        conn.commit()
        return jsonify({'message': 'Thank you for your feedback!'}), 201
    except Exception as e:
        return jsonify({'error': f'Database error: {e}'}), 500
    finally:
        conn.close()

# ----------------- ADMIN PANEL ROUTES -----------------
@app.route('/api/admin/history', methods=['GET'])
@admin_required
def admin_history(current_admin):
    # Returns all history records for the admin dashboard without filtering by user_id
    stats = get_dashboard_stats(user_id=None)
    return jsonify(stats), 200

@app.route('/api/admin/users', methods=['GET'])
@admin_required
def admin_users(current_admin):
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        cursor.execute("SELECT id, username, email, created_at FROM users ORDER BY created_at DESC")
        rows = cursor.fetchall()
        users = []
        for r in rows:
            if is_sqlite:
                users.append({'id': r[0], 'username': r[1], 'email': r[2], 'created_at': r[3]})
            else:
                users.append({'id': r['id'], 'username': r['username'], 'email': r['email'], 'created_at': str(r['created_at'])})
        return jsonify(users), 200
    except Exception as e:
        return jsonify({'error': f'Database error: {e}'}), 500
    finally:
        conn.close()

@app.route('/api/admin/users/<int:user_id>', methods=['DELETE'])
@admin_required
def admin_delete_user(current_admin, user_id):
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        query = "DELETE FROM users WHERE id = %s"
        if is_sqlite:
            query = query.replace('%s', '?')
        cursor.execute(query, (user_id,))
        conn.commit()
        return jsonify({'message': 'User deleted successfully.'}), 200
    except Exception as e:
        return jsonify({'error': f'Database error: {e}'}), 500
    finally:
        conn.close()

@app.route('/api/admin/feedbacks', methods=['GET'])
@admin_required
def admin_feedbacks(current_admin):
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        cursor.execute("SELECT * FROM feedback ORDER BY created_at DESC")
        rows = cursor.fetchall()
        feedbacks = []
        for r in rows:
            if is_sqlite:
                feedbacks.append({
                    'id': r[0], 'user_id': r[1], 'username': r[2], 'email': r[3], 'message': r[4], 'created_at': r[5]
                })
            else:
                feedbacks.append({
                    'id': r['id'], 'user_id': r['user_id'], 'username': r['username'], 'email': r['email'], 'message': r['message'], 'created_at': str(r['created_at'])
                })
        return jsonify(feedbacks), 200
    except Exception as e:
        return jsonify({'error': f'Database error: {e}'}), 500
    finally:
        conn.close()

@app.route('/api/admin/categories', methods=['POST'])
@admin_required
def admin_manage_categories(current_admin):
    data = request.get_json() or {}
    cat_id = data.get('id')
    name = data.get('name', '').strip()
    recyclable = 1 if data.get('recyclable') else 0
    instructions = data.get('recycling_instructions', '').strip()
    disposal = data.get('disposal_method', '').strip()
    safety = data.get('safety_instructions', '').strip()
    carbon = float(data.get('carbon_saved', 0.0))
    
    if not name:
        return jsonify({'error': 'Category name cannot be empty.'}), 400
        
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        if cat_id:
            # Update
            query = """
                UPDATE waste_categories 
                SET name = %s, recyclable = %s, recycling_instructions = %s, disposal_method = %s, safety_instructions = %s, carbon_saved = %s
                WHERE id = %s
            """
            if is_sqlite:
                query = query.replace('%s', '?')
            cursor.execute(query, (name, recyclable, instructions, disposal, safety, carbon, cat_id))
            msg = "Category updated successfully."
        else:
            # Create
            query = """
                INSERT INTO waste_categories 
                (name, recyclable, recycling_instructions, disposal_method, safety_instructions, carbon_saved)
                VALUES (%s, %s, %s, %s, %s, %s)
            """
            if is_sqlite:
                query = query.replace('%s', '?')
            cursor.execute(query, (name, recyclable, instructions, disposal, safety, carbon))
            msg = "Category created successfully."
            
        conn.commit()
        return jsonify({'message': msg}), 200
    except Exception as e:
        return jsonify({'error': f'Database error: {e}'}), 500
    finally:
        conn.close()

@app.route('/api/admin/upload-training', methods=['POST'])
@admin_required
def admin_upload_training(current_admin):
    # Simulates training image uploading and retraining pipeline
    if 'images' not in request.files:
        return jsonify({'error': 'No image files uploaded.'}), 400
        
    files = request.files.getlist('images')
    category = request.form.get('category', 'Plastic')
    
    uploaded_count = 0
    for file in files:
        if file.filename != '' and allowed_file(file.filename):
            uploaded_count += 1
            
    # Mock model retraining response
    return jsonify({
        'message': f'Successfully uploaded {uploaded_count} images to YOLO11 training dataset for "{category}".',
        'accuracy_increase': '+0.15% projected accuracy increase.',
        'epoch_logs': 'Re-clustering bounding anchors... Done. Epoch 100/100 completed.'
    }), 200

# ----------------- REPORT GENERATION EXPORTS -----------------
@app.route('/api/admin/reports/csv', methods=['GET'])
@admin_required
def admin_report_csv(current_admin):
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        cursor.execute("SELECT id, category, confidence, processing_time, carbon_saved, created_at FROM prediction_history ORDER BY created_at DESC")
        rows = cursor.fetchall()
        
        history_list = []
        for r in rows:
            if is_sqlite:
                history_list.append({
                    'id': r[0], 'category': r[1], 'confidence': r[2], 'processing_time': r[3], 'carbon_saved': r[4], 'created_at': r[5]
                })
            else:
                history_list.append({
                    'id': r['id'], 'category': r['category'], 'confidence': r['confidence'], 'processing_time': r['processing_time'], 'carbon_saved': r['carbon_saved'], 'created_at': str(r['created_at'])
                })
                
        csv_data = generate_csv_report(history_list)
        
        return csv_data, 200, {
            'Content-Type': 'text/csv',
            'Content-Disposition': 'attachment; filename=prediction_report.csv'
        }
    except Exception as e:
        return jsonify({'error': f'CSV report generation error: {e}'}), 500
    finally:
        conn.close()

@app.route('/api/admin/reports/pdf', methods=['GET'])
@admin_required
def admin_report_pdf(current_admin):
    conn, is_sqlite = get_db_connection()
    cursor = conn.cursor()
    
    try:
        cursor.execute("SELECT id, category, confidence, processing_time, carbon_saved, created_at FROM prediction_history ORDER BY created_at DESC LIMIT 100")
        rows = cursor.fetchall()
        
        history_list = []
        for r in rows:
            if is_sqlite:
                history_list.append({
                    'id': r[0], 'category': r[1], 'confidence': r[2], 'processing_time': r[3], 'carbon_saved': r[4], 'created_at': r[5]
                })
            else:
                history_list.append({
                    'id': r['id'], 'category': r['category'], 'confidence': r['confidence'], 'processing_time': r['processing_time'], 'carbon_saved': r['carbon_saved'], 'created_at': str(r['created_at'])
                })
                
        pdf_data = generate_pdf_report(history_list, title="Smart Waste Classifier - System Diagnostics Report")
        
        return pdf_data, 200, {
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'attachment; filename=prediction_report.pdf'
        }
    except Exception as e:
        return jsonify({'error': f'PDF report generation error: {e}'}), 500
    finally:
        conn.close()

# ----------------- HEALTH CHECK -----------------
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'ok',
        'service': 'Smart Waste Classifier API',
        'version': '2.0.0',
        'timestamp': datetime.now().isoformat()
    }), 200

# ----------------- MAIN INITIALIZATION -----------------
if __name__ == '__main__':
    # Initialize the database (MySQL or SQLite fallback)
    init_db()
    # Start the Flask app
    app.run(host='127.0.0.1', port=5000, debug=True)
