import urllib.request, json

def post(url, body, headers={}):
    data = json.dumps(body).encode()
    h = {'Content-Type': 'application/json', **headers}
    req = urllib.request.Request(url, data=data, headers=h, method='POST')
    try:
        r = urllib.request.urlopen(req)
        return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())

def get(url, headers={}):
    req = urllib.request.Request(url, headers=headers)
    try:
        r = urllib.request.urlopen(req)
        return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())

BASE = 'http://127.0.0.1:5000'
passed = 0
failed = 0

def check(label, condition, detail=''):
    global passed, failed
    if condition:
        passed += 1
        print(f'[PASS] {label} {detail}')
    else:
        failed += 1
        print(f'[FAIL] {label} {detail}')

# 1. Health
s, r = get(f'{BASE}/api/health')
check('Health Check', s == 200, f'- status={r.get("status")}')

# 2. Admin Login
s, r = post(f'{BASE}/api/auth/login', {'email_or_user': 'admin', 'password': 'adminpassword'})
check('Admin Login', s == 200, f'- user={r.get("user", {}).get("username")} is_admin={r.get("user", {}).get("is_admin")}')
token = r.get('token', '')
auth_header = {'Authorization': f'Bearer {token}'}

# 3. Categories
s, r = get(f'{BASE}/api/categories')
check('Categories Load', s == 200 and len(r) == 5, f'- {len(r)} categories: {[c["name"] for c in r]}')

# 4. ML Metrics
s, r = get(f'{BASE}/api/ml-metrics')
check('ML Metrics', s == 200, f'- keys: {list(r.keys())[:5]}')

# 5. Dashboard History
s, r = get(f'{BASE}/api/history')
check('Dashboard History', s == 200, f'- keys: {list(r.keys())[:5]}')

# 6. Admin Users List
s, r = get(f'{BASE}/api/admin/users', auth_header)
check('Admin Users API', s == 200, f'- {len(r) if isinstance(r, list) else r} users')

# 7. Register new user
s, r = post(f'{BASE}/api/auth/register', {'username': 'testuser99', 'email': 'testuser99@test.com', 'password': 'test1234'})
check('User Registration', s == 201, f'- {r.get("message", r.get("error"))}')

# 8. User Login
s, r = post(f'{BASE}/api/auth/login', {'email_or_user': 'testuser99', 'password': 'test1234'})
check('User Login', s == 200, f'- user={r.get("user", {}).get("username")} is_admin={r.get("user", {}).get("is_admin")}')

# 9. Admin Feedbacks
s, r = get(f'{BASE}/api/admin/feedbacks', auth_header)
check('Admin Feedbacks API', s == 200, f'- {len(r) if isinstance(r, list) else r} feedback items')

print(f'\n{"="*50}')
print(f'Results: {passed} PASSED, {failed} FAILED out of {passed+failed} tests')
