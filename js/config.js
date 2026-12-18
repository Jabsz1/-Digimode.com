/**
 * DIGI MODE — Global Site Configuration
 * 
 * To change the WhatsApp number:
 * Replace "94XXXXXXXXX" with your actual Sri Lankan international number (e.g. "94771234567").
 * Do NOT include '+' symbols, spaces, or hyphens.
 */

const WHATSAPP_NUMBER = "94758824413"; // 075 882 4413

const SITE_CONFIG = {
  name: "Digi Mode",
  tagline: "Home Appliances Sri Lanka",
  domain: window.location.hostname,
  phoneDisplay: "075 882 4413",
  address: {
    line1: "438/3 Samagi Mw",
    line2: "Wattala",
    city: "Wattala 11300",
    country: "Sri Lanka",
    full: "438/3 Samagi Mw, Wattala 11300, Sri Lanka"
  },
  hours: {
    weekdays: "Monday – Saturday: 9:00 AM – 7:30 PM",
    sunday: "Sunday & Poya Days: 10:00 AM – 5:00 PM"
  },
  social: {
    facebook: "",
    instagram: ""
  }
};

/**
 * Builds a direct WhatsApp click-to-chat URL.
 * Warns in console if WHATSAPP_NUMBER is still the placeholder, but preserves usability.
 * @param {string} text - URL-encoded or plain text message
 * @returns {string} WhatsApp URL
 */
function getWhatsAppLink(text = "") {
  if (WHATSAPP_NUMBER === "94XXXXXXXXX" || !WHATSAPP_NUMBER) {
    console.warn(
      "[Digi Mode] Notice: WHATSAPP_NUMBER in js/config.js is currently set to a placeholder ('" +
      WHATSAPP_NUMBER +
      "'). Update this with your live Sri Lankan business number before production launch."
    );
  }
  const cleanNumber = (WHATSAPP_NUMBER || "94XXXXXXXXX").replace(/[^0-9]/g, "");
  const encodedText = encodeURIComponent(text.trim());
  return `https://wa.me/${cleanNumber}${encodedText ? `?text=${encodedText}` : ""}`;
}

/**
 * Formats a product enquiry message exactly per specification.
 * @param {Object} product
 * @returns {string} Fully encoded WhatsApp URL
 */
function getProductEnquiryUrl(product) {
  if (!product) return getWhatsAppLink("Hello Digi Mode, I have an enquiry regarding your appliances.");

  const priceText = Number.isFinite(product.price) && product.price > 0 
    ? `LKR ${Number(product.price).toLocaleString("en-LK")}` 
    : "Price on request";

  const message = 
`Hello Digi Mode,

I'd like details on this product:

Product: ${product.name}
Brand: ${product.brand}
Category: ${product.category} > ${product.subcategory}
Listed price: ${priceText}

Please share availability, warranty and delivery to my area.`;

  return getWhatsAppLink(message);
}

/**
 * Formats a general contact enquiry into a clean WhatsApp message.
 * @param {Object} data - Form data with name, phone, message, preferredCategory
 * @returns {string} Formatted WhatsApp URL
 */
function getContactEnquiryUrl(data) {
  const name = data.name || "Customer";
  const phone = data.phone ? `\nPhone: ${data.phone}` : "";
  const cat = data.category ? `\nInterested in: ${data.category}` : "";
  const notes = data.message ? `\n\nNotes / Request:\n"${data.message}"` : "";

  const message = 
`Hello Digi Mode,

My name is ${name}.${phone}${cat}${notes}

Please provide more details on product availability and showroom appointments.`;

  return getWhatsAppLink(message);
}

// Global fallback handler for broken images
window.handleImageError = function(img) {
  if (img && !img.dataset.fallbackApplied) {
    img.dataset.fallbackApplied = "true";
    img.src = "/assets/images/placeholder.svg";
  }
};

if(typeof document!=="undefined")document.addEventListener("error",e=>{if(e.target instanceof HTMLImageElement)handleImageError(e.target);},true);
