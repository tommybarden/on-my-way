import { sendNotification } from "@/services/server/notifications";
import { NextResponse } from "next/server";

export async function GET() {
    // Disabled: this route is unprotected and sends notifications to all subscribers.
    // Remove the line below to enable it for debugging.
    return NextResponse.json({ error: "Disabled" }, { status: 404 });

    const messages = [
        { title: "TEST", body: "Testar bara" },
        { title: "Ett test", body: "Testar bara" },
        { title: "Testing testing!", body: "Testar bara push" },
    ];

    const randomMessage = messages[Math.floor(Math.random() * messages.length)];

    try {
        const result = await sendNotification(randomMessage.title, randomMessage.body);
        return NextResponse.json({ message: "Push-notiser skickade!", result }, { status: 200 });
    } catch (err) {
        console.error("❌ Failed to send notifications:", err);
        return NextResponse.json({ error: "Misslyckades att skicka notiser" }, { status: 500 });
    }
}
