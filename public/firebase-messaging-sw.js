importScripts("https://www.gstatic.com/firebasejs/10.7.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.7.0/firebase-messaging-compat.js");

firebase.initializeApp({
        apiKey: "AIzaSyDC8NIFJqbskWHLDLc4i4rm9_EKUNhmcXs",
        authDomain: "moonlight-cafe-c0bfa.firebaseapp.com",
        projectId: "moonlight-cafe-c0bfa",
        storageBucket: "moonlight-cafe-c0bfa.firebasestorage.app",
        messagingSenderId: "268115717942",
        appId: "1:268115717942:web:3dd27a383102c255c78d97",
        measurementId: "G-X5PBH5WV1T"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
        self.registration.showNotification(payload.notification.title, {
                body: payload.notification.body,
                data: payload.data
        });
});

self.addEventListener('notificationclick', function (event) {
        event.notification.close();

        let click_action = '/';
        if (event.notification.data && event.notification.data.clickaction) {
                click_action = event.notification.data.clickaction;
        }

        const urlToOpen = new URL(click_action, self.location.origin).href;

        event.waitUntil(
                clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
                        for (let i = 0; i < clientList.length; i++) {
                                const client = clientList[i];
                                if (client.url && 'focus' in client) {
                                        client.navigate(urlToOpen);
                                        return client.focus();
                                }
                        }
                        if (clients.openWindow) {
                                return clients.openWindow(urlToOpen);
                        }
                })
        );
});
