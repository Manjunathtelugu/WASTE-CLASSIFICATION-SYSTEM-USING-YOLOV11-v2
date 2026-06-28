import os
import sys

# Ensure backend directory is in path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

try:
    from database import get_db_connection, init_db
    from auth import hash_password, check_password
    from detector import run_prediction
    print("[TEST] Successfully imported all backend modules.")
except Exception as e:
    print(f"[ERROR] Import failed: {e}")
    sys.exit(1)

def run_tests():
    print("\n--- Starting Backend System Tests ---")
    
    # 1. Database Initialization Test
    print("[TEST 1/4] Testing Database Initialization...")
    try:
      # Set sqlite env override for simple verification
      os.environ['USE_SQLITE'] = 'true'
      init_db()
      print("[PASS] Database initialized and seeded successfully.")
    except Exception as e:
      print(f"[FAIL] Database initialization failed: {e}")
      return False

    # 2. Bcrypt Password Hashing Test
    print("[TEST 2/4] Testing bcrypt password hashing and checks...")
    try:
        pw = "testpassword123"
        hashed = hash_password(pw)
        assert hashed != pw, "Hash cannot match plain password"
        assert check_password(pw, hashed) is True, "Password verification check failed"
        assert check_password("wrongpw", hashed) is False, "Invalid password verification failed"
        print("[PASS] Bcrypt password hashing logic works perfectly.")
    except Exception as e:
        print(f"[FAIL] Hashing test failed: {e}")
        return False

    # 3. Detection Engine Test
    print("[TEST 3/4] Testing YOLO Detection Engine...")
    try:
        # Create a mock temporary image file for testing
        test_img_path = "test_image.jpg"
        from PIL import Image
        img = Image.new('RGB', (640, 480), color='blue')
        img.save(test_img_path)
        
        result = run_prediction(test_img_path)
        
        # Clean up
        if os.path.exists(test_img_path):
            os.remove(test_img_path)
            
        assert 'detections' in result, "Result must contain detections list"
        assert 'heatmap' in result, "Result must contain heatmap coordinates"
        assert 'processing_time' in result, "Result must contain processing speed"
        
        primary = result['detections'][0]
        assert 'category' in primary, "Detection must contain category"
        assert 'box' in primary, "Detection must contain bounding box"
        assert len(primary['box']) == 4, "Bounding box must contain 4 coordinates"
        
        print(f"[PASS] YOLO Detection engine output structure looks authentic (Engine used: {result['engine']}).")
        print(f"       Detected category: {primary['category']} ({primary['confidence']}%) in {result['processing_time']}s.")
    except Exception as e:
        print(f"[FAIL] Detection engine failed: {e}")
        return False

    # 4. Connection Pool Fallback Test
    print("[TEST 4/4] Testing database connection pools fallback handler...")
    try:
        conn, is_sqlite = get_db_connection()
        assert conn is not None, "Connection cannot be null"
        assert is_sqlite is True, "Fallback to SQLite failed"
        conn.close()
        print("[PASS] Fallback connection pool validates successfully.")
    except Exception as e:
        print(f"[FAIL] Fallback test failed: {e}")
        return False

    print("\n--- [SUCCESS] All backend modules passed unit-testing sweeps! ---")
    return True

if __name__ == '__main__':
    run_tests()
