
import os
import pyrebase

firebase_config = {
    "apiKey": "YOUR_NEW_API_KEY",
    "authDomain": "q-easy-new.firebaseapp.com",
    "databaseURL": "YOUR_EXACT_DATABASE_URL",
    "projectId": "q-easy-new",
    "storageBucket": "YOUR_NEW_STORAGE_BUCKET",
    "messagingSenderId": "YOUR_NEW_MESSAGING_SENDER_ID",
    "appId": "YOUR_NEW_APP_ID",
    "serviceAccount": os.path.join(
        os.path.dirname(__file__),
        "firebase-service-account.json"
    )
}

firebase = pyrebase.initialize_app(firebase_config)
db = firebase.database()

print("Firebase connection initialized successfully!")
