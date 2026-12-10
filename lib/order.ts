const tokenPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isRequestId(value: string | null): value is string {
  return value !== null && tokenPattern.test(value);
}

export function parseOrder(input: unknown) {
  if (!input || typeof input !== "object") return null;
  const candidate = input as Record<string, unknown>;
  if (typeof candidate.name !== "string" || typeof candidate.phone !== "string" ||
    typeof candidate.address !== "string" || typeof candidate.quantity !== "number" ||
    (candidate.website !== undefined && candidate.website !== "")) return null;

  const name = candidate.name.trim();
  const phone = candidate.phone.trim();
  const phoneDigits = phone.replace(/\D/g, "");
  const address = candidate.address.trim();
  const quantity = candidate.quantity;
  if (name.length < 2 || name.length > 100 || address.length < 5 || address.length > 600 ||
    !/^\+?[0-9 ().-]{7,24}$/.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 15 ||
    !Number.isInteger(quantity) || quantity < 1 || quantity > 100) return null;

  return { name, phone, phoneDigits, address, quantity };
}

export function whatsappLink(number: string | undefined, reference: string) {
  if (!number) return undefined;
  const recipient = number.trim().replace(/^\+/, "");
  if (!/^[1-9][0-9]{6,14}$/.test(recipient)) return undefined;
  const query = new URLSearchParams({ text: "Hello SABRA, I would like to follow up on order request " + reference + "." });
  return "https://wa.me/" + recipient + "?" + query.toString();
}
