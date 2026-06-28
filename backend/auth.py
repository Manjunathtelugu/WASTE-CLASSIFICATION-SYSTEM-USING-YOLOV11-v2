import os
import jwt
import bcrypt
import datetime
from functools import wraps
from flask import request, jsonify
from database import get_db_connection

SECRET_KEY = os.environ.get('SECRET_KEY', 'smart_waste_secret_key_2026_xyz123')

def hash_password(password):
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

def check_password(password, hashed_password): 
    try:
        return bcrypt.checkpw(password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception as e:
        print(f"Bcrypt check password failed: {e}")
        return False

def generate_token(user_id, username, is_admin=False):
    payload = {
        'user_id': user_id,
        'username': username,
        'is_admin': is_admin,
        'exp': datetime.datetime.utcnow() + datetime.timedelta(days=1)
    }
    return jwt.encode(payload, SECRET_KEY, algorithm='HS256')

def decode_token(token):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=['HS256'])
        return payload
    except jwt.ExpiredSignatureError:
        return {'error': 'Token has expired'}
    except jwt.InvalidTokenError:
        return {'error': 'Invalid token'}

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        # Check if auth header is present
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(' ')[1]
                
        if not token:
            return jsonify({'error': 'Token is missing'}), 401
            
        decoded = decode_token(token)
        if 'error' in decoded:
            return jsonify({'error': decoded['error']}), 401
            
        # Get user from database
        conn, is_sqlite = get_db_connection()
        cursor = conn.cursor()
        
        user_id = decoded['user_id']
        is_admin = decoded.get('is_admin', False)
        
        current_user = None
        if is_admin:
            query = "SELECT * FROM admin WHERE id = %s"
            if is_sqlite:
                query = query.replace('%s', '?')
            cursor.execute(query, (user_id,))
            res = cursor.fetchone()
            if res:
                if is_sqlite:
                    current_user = {
                        'id': res[0],
                        'username': res[1],
                        'is_admin': True
                    }
                else:
                    current_user = {
                        'id': res['id'],
                        'username': res['username'],
                        'is_admin': True
                    }
        else:
            query = "SELECT * FROM users WHERE id = %s"
            if is_sqlite:
                query = query.replace('%s', '?')
            cursor.execute(query, (user_id,))
            res = cursor.fetchone()
            if res:
                if is_sqlite:
                    current_user = {
                        'id': res[0],
                        'username': res[1],
                        'email': res[2],
                        'is_admin': False
                    }
                else:
                    current_user = {
                        'id': res['id'],
                        'username': res['username'],
                        'email': res['email'],
                        'is_admin': False
                    }
        
        conn.close()
        
        if not current_user:
            return jsonify({'error': 'User not found'}), 401
            
        return f(current_user, *args, **kwargs)
        
    return decorated

def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(' ')[1]
        elif 'Authorization' in request.args:
            auth_header = request.args.get('Authorization')
            if auth_header.startswith('Bearer '):
                token = auth_header.split(' ')[1]
                
        if not token:
            return jsonify({'error': 'Token is missing'}), 401
            
        decoded = decode_token(token)
        if 'error' in decoded:
            return jsonify({'error': decoded['error']}), 401
            
        if not decoded.get('is_admin', False):
            return jsonify({'error': 'Admin privileges required'}), 403
            
        conn, is_sqlite = get_db_connection()
        cursor = conn.cursor()
        query = "SELECT * FROM admin WHERE id = %s"
        if is_sqlite:
            query = query.replace('%s', '?')
        cursor.execute(query, (decoded['user_id'],))
        res = cursor.fetchone()
        conn.close()
        
        if not res:
            return jsonify({'error': 'Admin not found'}), 401
            
        if is_sqlite:
            current_admin = {'id': res[0], 'username': res[1], 'is_admin': True}
        else:
            current_admin = {'id': res['id'], 'username': res['username'], 'is_admin': True}
            
        return f(current_admin, *args, **kwargs)
        
    return decorated
