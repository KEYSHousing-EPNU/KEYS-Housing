import { useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch, imageUrl } from "../api";
import "./ChatAssistant.css";

const suggestions = [
  "رشحلي سكن مناسب لميزانيتي",
  "عايز أرخص اختيار",
  "إزاي أوصل للجامعة؟",
];

export default function ChatAssistant({ preferences }) {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "أهلًا بيك في KEYS Assistant. أقدر أساعدك تلاقي سكن مناسب أو أوجّهك لاستخدام مخطط المواصلات.",
      properties: [],
    },
  ]);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(text = value) {
    const message = text.trim();
    if (!message || loading) return;

    setMessages((current) => [...current, { role: "user", text: message }]);
    setValue("");
    setError("");
    setLoading(true);

    try {
      const result = await apiFetch("/api/ai/chat", {
        method: "POST",
        body: {
          message,
          preferences: preferences || undefined,
        },
      });

      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          text: result.message || "لم أتمكن من تكوين إجابة.",
          properties: Array.isArray(result.recommendations)
            ? result.recommendations
            : [],
        },
      ]);
    } catch (err) {
      setError(err.message || "تعذر الاتصال بالمساعد.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="keys-chat" aria-label="KEYS AI Assistant">
      <div className="keys-chat-heading">
        <div className="keys-chat-avatar" aria-hidden="true">✦</div>
        <div>
          <h2>KEYS AI Assistant</h2>
          <p>اسأل عن السكن أو اطلب ترشيحات مبنية على بيانات العقارات</p>
        </div>
        <span className="keys-chat-status">ASSISTANT</span>
      </div>

      <div className="keys-chat-messages" aria-live="polite">
        {messages.map((item, index) => (
          <div
            className={`keys-chat-message ${item.role}`}
            key={`${item.role}-${index}`}
          >
            <div className="keys-chat-bubble" dir="auto">{item.text}</div>

            {item.properties?.length > 0 && (
              <div className="keys-chat-properties">
                {item.properties.map((property) => (
                  <Link
                    className="keys-chat-property"
                    to={`/apartment/${property.property_id}`}
                    key={property.property_id}
                  >
                    {property.image_url ? (
                      <img
                        src={imageUrl(property.image_url)}
                        alt={property.title || "Property"}
                        loading="lazy"
                      />
                    ) : (
                      <div className="keys-chat-property-placeholder">⌂</div>
                    )}
                    <span className="keys-chat-property-info">
                      <strong>{property.title}</strong>
                      <small>
                        {property.district || property.city || "Location not specified"}
                      </small>
                      <b>
                        {Number(property.monthly_rent || 0).toLocaleString("en")} EGP / month
                      </b>
                    </span>
                    <span className="keys-chat-match">
                      {Math.round(property.compatibility_score || 0)}%
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="keys-chat-message assistant">
            <div className="keys-chat-bubble keys-chat-thinking">
              جاري تحليل طلبك والبحث في العقارات...
            </div>
          </div>
        )}
      </div>

      {messages.length === 1 && (
        <div className="keys-chat-suggestions">
          {suggestions.map((suggestion) => (
            <button
              type="button"
              key={suggestion}
              onClick={() => sendMessage(suggestion)}
              disabled={loading}
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {error && <p className="keys-chat-error" role="alert">{error}</p>}

      <form
        className="keys-chat-form"
        onSubmit={(event) => {
          event.preventDefault();
          sendMessage();
        }}
      >
        <input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="اكتب سؤالك هنا..."
          aria-label="اكتب رسالتك إلى مساعد KEYS"
          maxLength={1000}
          disabled={loading}
        />
        <button type="submit" disabled={loading || !value.trim()}>
          {loading ? "..." : "إرسال"}
        </button>
      </form>
      <p className="keys-chat-disclaimer">
        المساعد الحالي يعتمد على فهم أوامر محددة وبيانات المشروع، وليس نموذج محادثة توليديًا خارجيًا.
      </p>
    </section>
  );
}
