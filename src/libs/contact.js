// business logic tier
export async function contactInfo({
  name,
  uicEmail,
  email,
  pickupDate,
  order = [],
  scriptURL = import.meta.env.PUBLIC_CONTACT_SCRIPT_URL ??
    import.meta.env.CONTACT_SCRIPT_URL,
  scriptSecret = import.meta.env.PUBLIC_CONTACT_SCRIPT_SECRET ??
    import.meta.env.CONTACT_SCRIPT_SECRET,
}) {
  if (!scriptURL || !scriptSecret) {
    throw new Error(
      "Missing PUBLIC_CONTACT_SCRIPT_URL/CONTACT_SCRIPT_URL or PUBLIC_CONTACT_SCRIPT_SECRET/CONTACT_SCRIPT_SECRET"
    );
  }

  const res = await fetch(scriptURL, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": "text/plain;charset=utf-8" }, // text/plain avoids a CORS preflight
    body: JSON.stringify({
      secret: scriptSecret,
      name,
      uicEmail,
      email,
      pickupDate,
      order,
    }),
  });

  if (!res.ok) {
    throw new Error(`Request failed: ${res.status}`);
  }

  const text = await res.text();
  if (!text) return { ok: true };

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: true, raw: text };
  }

  if (parsed && parsed.ok === false) {
    throw new Error(parsed.error || "Order submission failed");
  }

  return parsed;
}
