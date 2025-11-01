import requests
import json

url = 'http://localhost:3000/api/auth/login'
data = {
    'email': 'admin@techpulsebd.com',
    'password': 'admin123'
}
headers = {'Content-Type': 'application/json'}

try:
    response = requests.post(url, json=data, headers=headers)
    print('Status Code:', response.status_code)
    print('Headers:', dict(response.headers))
    print('Response:', response.text)
except Exception as e:
    print('Error:', str(e))