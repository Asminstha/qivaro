/** Words for the public pages. Kept as data so routes, FAQ markup and structured data share one source. */
export const FAQ: { group: string; items: [string, string][] }[] = [
  { group: "General", items: [
    ["Are QR codes made here free?", "Yes. Creating and downloading codes costs nothing and needs no account."],
    ["Do I need an account?", "No. There is no sign-up anywhere in Qivaro."],
    ["Does Qivaro track scans?", "No. A static code goes straight to its content, so Qivaro never learns that it was scanned. Remote scan analytics are not available."],
  ] },
  { group: "Static codes", items: [
    ["Do static QR codes expire?", "Qivaro static QR codes have no built-in expiration. Their destinations remain usable as long as the encoded information or destination remains valid."],
    ["Can I change the destination after printing?", "No. The content is inside the pattern itself. To change it, make a new code and reprint."],
  ] },
  { group: "Creation and design", items: [
    ["Which content types are supported?", "Websites, text, Wi-Fi, email, phone, SMS, contacts, locations, YouTube, social profiles, events, images, video, documents, app links and raw data."],
    ["Can I add a logo?", "Yes. Upload a PNG, JPEG, WebP or SVG. Use error correction Q or H, keep the logo small and test the result."],
  ] },
  { group: "Downloads", items: [
    ["Which formats can I download?", "PNG, SVG, JPEG, WebP and PDF."],
    ["Which format should I print with?", "SVG or PDF. Both stay sharp at any size. A PDF of a gradient design contains a high-resolution image instead of vectors."],
  ] },
  { group: "Images and video", items: [
    ["Can I make a code for a photo on my phone?", "Only after the photo is online. Qivaro does not host files. Publish it with a service you choose, then paste the public link."],
  ] },
  { group: "Privacy", items: [
    ["Where does my data go?", "Codes and images are processed in your browser. Saved projects stay in this browser. The website you link to is outside Qivaro's control."],
  ] },
  { group: "Troubleshooting", items: [
    ["My code will not scan. What should I check?", "Use a dark code on a light background, keep 4 modules of margin, shrink or remove the logo, shorten the content and print larger."],
  ] },
];

type Section = [heading: string, paragraphs: string[]];
export const ARTICLES: Record<string, { title: string; lead: string; sections: Section[] }> = {
  "/features": { title: "What Qivaro does", lead: "A QR generator and a few image tools that run in your browser.", sections: [
    ["Sixteen content types", ["Links, Wi-Fi, contact cards, events, messages and more, each with its own validation and standard encoding."]],
    ["Design control", ["Six patterns, four corner shapes, separate corner colors, gradients, logos, text frames and twelve templates. Warnings tell you when a choice may hurt scanning."]],
    ["Vector export", ["SVG and PDF stay sharp on packaging and posters. PNG, JPEG and WebP are there for screens."]],
    ["Private by default", ["No registration and no tracking scripts. Saving a project is optional and stays in your browser."]],
    ["Accessible and responsive", ["Keyboard operable, light and dark themes, reduced-motion support and a single-column layout on phones."]],
  ] },
  "/how-to-use": { title: "How to make a QR code that scans", lead: "Seven steps, the last of which people skip and regret.", sections: [
    ["1. Choose a type", ["Pick what should happen when someone scans, such as opening a page or joining Wi-Fi."]],
    ["2. Enter the information", ["Paste links in full, including https://. Shorter content makes a simpler code."]],
    ["3. Customize", ["Keep the code darker than the background. Start from a template if you are unsure."]],
    ["4. Add a logo if you want one", ["Keep it near 18% of the width and use error correction H."]],
    ["5. Review the warnings", ["Fix configuration issues before downloading."]],
    ["6. Download", ["Use SVG or PDF for print and PNG for screens."]],
    ["7. Test before printing", ["Scan a printed proof with at least one iPhone and one Android phone, at the distance people will stand."]],
    ["Common mistakes", ["Inverted colors, cropped margins, tiny prints, links that need a login, and printing before testing."]],
    ["How large should the code be?", ["A common rule of thumb is one tenth of the scanning distance: about 4 cm for something read at 40 cm, and 30 cm for something read at 3 metres. Dense codes need to be larger."]],
    ["Which colors are safe?", ["A dark code on a plain, light background. Avoid pale colors, photographs behind the code and light-on-dark designs."]],
    ["What error correction should I use?", ["M is a sensible default. Choose Q or H when you add a logo or expect the print to get scratched. Higher levels make the pattern denser."]],
  ] },
  "/about": { title: "Built for a world that moves quickly.", lead: "Qivaro makes QR creation simple, expressive and accessible.", sections: [
    ["Why it exists", ["It removes unnecessary barriers between information and the people who need it."]],
    ["What it values", ["Privacy first, thoughtful simplicity, creative freedom, practical technology and accessible design."]],
  ] },
  "/privacy-policy": { title: "Privacy policy", lead: "Draft. Have this reviewed before publishing it.", sections: [
    ["No accounts", ["Qivaro does not ask you to register or give personal details."]],
    ["Processing", ["QR content, logos and images are processed in your browser and are not sent to Qivaro."]],
    ["Local storage", ["Your theme choice is remembered in this browser. Projects are stored only if you choose Save locally. You can delete them on the Saved projects page or by clearing site data."]],
    ["Hosting logs", ["The site is served by a hosting provider, such as Cloudflare, which processes requests, including IP address and browser type, under its own policy."]],
    ["External links", ["Sites you link to or visit have their own practices."]],
    ["Analytics and changes", ["There are no analytics today. If that changes, this policy will be updated first."]],
  ] },
  "/terms-of-use": { title: "Terms of use", lead: "Draft. Have this reviewed by a qualified person before publishing it.", sections: [
    ["Permitted use", ["You may use Qivaro to create codes for lawful personal and commercial purposes."]],
    ["Your responsibility", ["You are responsible for the content you encode and for having the rights to any logo you add."]],
    ["Prohibited use", ["Do not create codes meant to deceive, phish, spread malware or harm others."]],
    ["Third-party links", ["Qivaro does not control or vouch for destinations."]],
    ["No guarantees", ["The service is provided as is. It may be unavailable, and no code is guaranteed to scan or its destination to stay online."]],
    ["Liability and changes", ["To the extent the law allows, the operator is not liable for losses from use of the service, including reprint costs. These terms may change."]],
  ] },
};

/** Unique copy for each /qr-code/<type> page. */
export const LANDING: Record<string, [title: string, lead: string, tip: string]> = {
  url: ["Website QR code generator", "Send people to any web page with one scan.", "Use the shortest stable address you control, so the printed code stays useful."],
  text: ["Text QR code generator", "Show a short message without any website.", "Plain text works offline on the scanning phone. Keep it short for a simple pattern."],
  wifi: ["Wi-Fi QR code generator", "Let guests join your network without typing.", "Use a guest network. Anyone who sees the code can read the password."],
  email: ["Email QR code generator", "Open a ready-written email on the scanner's phone.", "Keep the subject specific so you can sort replies."],
  phone: ["Phone number QR code generator", "Let people call you with one scan and a tap.", "Include the country code so visitors from abroad can dial."],
  sms: ["SMS QR code generator", "Start a text message with your number filled in.", "Test the pre-filled message on both iPhone and Android."],
  contact: ["Contact vCard QR code generator", "Put your details straight into someone's contacts.", "For business cards, name, phone and email are usually enough."],
  location: ["Location QR code generator", "Point people to a place on the map.", "Check the pin in a map before printing."],
  youtube: ["YouTube QR code generator", "Open your video or channel from print.", "Use a public or unlisted video. Private videos will not play for others."],
  "social-media": ["Social media QR code generator", "Turn a profile link into a follow opportunity.", "Link one profile per code and say which network it is."],
  event: ["Event QR code generator", "Give guests the date, time and place in their calendar.", "Set the time zone when guests travel or join online."],
  image: ["Public image URL QR code generator", "Link to a picture that is already online.", "Open the link in a private window to confirm it is public."],
  video: ["Video link QR code generator", "Link to a video you have already published.", "Mind mobile data: long, large videos load slowly."],
  document: ["PDF and document QR code generator", "Link menus, manuals and forms.", "Set sharing to anyone with the link, then test signed out."],
  app: ["App download QR code generator", "Send people to your app's store page.", "For two stores, make two labeled codes or link a page you own that lists both."],
};

/** Sample values for the "Fill an example" button. They use reserved example domains and numbers. */
export const EXAMPLES: Record<string, Record<string, string>> = {
  url: { url: "https://example.com/menu" },
  text: { text: "Welcome! Ask us about today's special." },
  wifi: { ssid: "Cafe Guest", security: "WPA", password: "example-pass" },
  email: { to: "hello@example.com", subject: "Enquiry", body: "I would like to know more." },
  phone: { number: "+1 202 555 0100" },
  sms: { number: "+1 202 555 0100", message: "Please call me back." },
  contact: { first: "Alex", last: "Sample", org: "Example Studio", phone: "+1 202 555 0100", email: "alex@example.com" },
  location: { lat: "27.7172", lon: "85.3240", label: "Kathmandu" },
  event: { title: "Open day", start: "2027-03-01T10:00", end: "2027-03-01T13:00", zone: "Asia/Kathmandu", place: "Main hall" },
};
