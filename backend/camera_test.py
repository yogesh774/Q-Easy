import cv2

cap = cv2.VideoCapture(0, cv2.CAP_DSHOW)

if cap.isOpened():
    ret, frame = cap.read()

    if ret:
        cv2.imwrite("camera_test.jpg", frame)
        print("SUCCESS: Camera is working!")
    else:
        print("ERROR: Camera opened but no frame received.")
else:
    print("ERROR: Camera not detected.")

cap.release()
