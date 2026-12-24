from flask import Flask, request, jsonify, Response
from flask_cors import CORS
from firebase_config import db
import datetime
import cv2
from ultralytics import YOLO
import time
import threading
from twilio.rest import Client

app = Flask(__name__)
CORS(app)

TWILIO_ACCOUNT_SID = 'YOUR_TWILIO_ACCOUNT_SID'
TWILIO_AUTH_TOKEN = 'YOUR_TWILIO_AUTH_TOKEN'
TWILIO_PHONE_NUMBER = 'YOUR_TWILIO_PHONE_NUMBER'

try:
    twilio_client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
except Exception as e:
    print(f"⚠️ Warning: Twilio client failed to initialize. SMS notifications will not work. Error: {e}")
    twilio_client = None

model = YOLO('yolov8n.pt')
cap = cv2.VideoCapture(0)
time.sleep(2.0)

output_frame = None
lock = threading.Lock()

def check_for_notifications(current_count):
    if not twilio_client:
        return
    try:
        requests_node = db.child("notification_requests").get()
        if not requests_node.val():
            return

        for request_id, details in list(requests_node.val().items()):
            if current_count <= details['target_count']:
                print(f"🔔 Triggering SMS notification for {details['phone_number']}...")
                try:
                    message = twilio_client.messages.create(
                        body=f"Q-Easy Alert: The queue is now at {current_count}. It's a good time to head back!",
                        from_=TWILIO_PHONE_NUMBER,
                        to=details['phone_number']
                    )
                    print(f"   -> SMS sent successfully! SID: {message.sid}")
                    db.child("notification_requests").child(request_id).remove()
                except Exception as e:
                    print(f"   -> ❌ Failed to send SMS: {e}")
                    db.child("notification_requests").child(request_id).remove()
    except Exception as e:
        print(f"❌ Error checking notifications: {e}")

def video_and_notification_processing():
    global output_frame
    last_db_update_time = 0
    DB_UPDATE_INTERVAL = 5

    while True:
        success, frame = cap.read()
        if not success:
            time.sleep(0.1)
            continue
        
        results = model(frame, verbose=False)
        annotated_frame = results[0].plot()
        
        person_count = 0
        for r in results:
            for box in r.boxes:
                if model.names[int(box.cls)] == 'person' and box.conf[0] >= 0.70:
                    person_count += 1
        
        cv2.putText(annotated_frame, f'Live Count: {person_count}', (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
        
        with lock:
            output_frame = annotated_frame.copy()

        current_time = time.time()
        if current_time - last_db_update_time >= DB_UPDATE_INTERVAL:
            predicted_wait = round(person_count * 1.5, 2)
            timestamp = datetime.datetime.now().isoformat()
            
            live_data_update = {'queue_count': person_count, 'predicted_wait': predicted_wait, 'timestamp': timestamp}
            db.child('live_queue').update(live_data_update)
            db.child('historical_data').push(live_data_update)
            print(f"✅ Firebase updated with count: {person_count}")
            
            check_for_notifications(person_count)
            last_db_update_time = current_time

@app.route('/')
def home():
    return "Q-Easy Backend with Video Streaming & SMS is running! 🚀"

@app.route('/get_token', methods=['POST'])
def get_token():
    try:
        last_token = db.child('live_queue/last_generated_token').get().val() or 0
        new_token = last_token + 1
        db.child('live_queue/last_generated_token').set(new_token)
        return jsonify({"success": True, "token": new_token}), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/next_token', methods=['POST'])
def next_token():
    try:
        live_queue_data = db.child('live_queue').get().val() or {}
        now_serving = live_queue_data.get('now_serving', 0)
        cycle_count = live_queue_data.get('cycle_count', 0)
        total_served_count = live_queue_data.get('total_served_count', 0)

        new_total_served = total_served_count + 1
        update_data = {'total_served_count': new_total_served}

        if new_total_served % 3 == 0 and new_total_served > 0:
            update_data['now_serving'] = 0  
            update_data['cycle_count'] = cycle_count + 1
        else:
            update_data['now_serving'] = now_serving + 1

        db.child('live_queue').update(update_data)
        
        return jsonify({"success": True, **update_data}), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/reset_queue', methods=['POST'])
def reset_queue():
    try:
        reset_data = {
            'now_serving': 0, 
            'last_generated_token': 0, 
            'cycle_count': 0,
            'total_served_count': 0
        }
        db.child('live_queue').update(reset_data)
        return jsonify({"success": True, "message": "Queue has been reset."}), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500

@app.route('/register-for-notification', methods=['POST'])
def register_for_notification():
    try:
        data = request.get_json()
        phone_number = data['phoneNumber']
        target_count = int(data['targetCount'])
        notification_request = {
            'phone_number': phone_number,
            'target_count': target_count,
            'timestamp': datetime.datetime.now().isoformat()
        }
        db.child("notification_requests").push(notification_request)
        return jsonify({"success": True, "message": "Notification request saved."}), 200
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 400

def generate_frames():
    global output_frame
    while True:
        with lock:
            if output_frame is None: 
                continue
            (flag, encodedImage) = cv2.imencode(".jpg", output_frame)
            if not flag: 
                continue
        yield(b'--frame\r\n'
              b'Content-Type: image/jpeg\r\n\r\n' + 
              bytearray(encodedImage) + b'\r\n')

@app.route("/video_feed")
def video_feed():
    return Response(generate_frames(), mimetype="multipart/x-mixed-replace; boundary=frame")

if __name__ == '__main__':
    processing_thread = threading.Thread(target=video_and_notification_processing)
    processing_thread.daemon = True
    processing_thread.start()
    app.run(host='0.0.0.0', port=5000, debug=True, threaded=True, use_reloader=False)

cap.release()
cv2.destroyAllWindows()
