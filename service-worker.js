self.addEventListener("push", (event) => {
    const data = event.data ? event.data.json() : {};

    const title = data.title || "RecoverTrust";

    const options = {
        body: data.body || "You have a new message.",
        icon: "/favicon.ico",
        badge: "/favicon.ico",
        data: {
            url: data.url || "/dashboard.html"
        }
    };

    event.waitUntil(
        self.registration.showNotification(title, options)
    );
});

self.addEventListener("notificationclick", (event) => {
    event.notification.close();

    const url = event.notification.data.url;

    event.waitUntil(
        clients.openWindow(url)
    );
});