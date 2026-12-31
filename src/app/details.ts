/** Long-form copy for each /qr-code/<type> page: when to use it, tips, and direct answers. */
export interface Detail { use: string; tips: string[]; faq: [string, string][] }

export const DETAILS: Record<string, Detail> = {
  url: {
    use: "A website code suits any printed item that should lead somewhere online: a menu, a booking page, a product manual or a feedback form. The full address is stored in the pattern, so the phone needs no middle service to read it.",
    tips: ["Use a page on a domain you control, so you can change what it shows without reprinting.", "Shorter addresses make simpler patterns that are easier to scan when printed small.", "Make sure the page is readable on a phone, since that is where every visitor arrives."],
    faq: [["Will a website QR code stop working?", "The code itself has no expiry. It stops being useful only if the page is moved or removed."], ["Can I add tracking parameters?", "Yes. Anything in the address is encoded, so your own website analytics can read it. It also makes the pattern denser."], ["Do visitors need an app?", "Most current phone cameras open QR links without a separate app."]],
  },
  text: {
    use: "A text code shows words on the scanner's screen with no website behind it. It works for serial numbers, short instructions, locker labels and treasure hunts.",
    tips: ["Keep messages short; long text produces a dense code.", "Test non-Latin scripts and emoji on several phones.", "Do not put secrets in a code that others can see."],
    faq: [["Does a text code need the internet?", "No. The text is inside the code, so the phone can show it offline."], ["How much text fits?", "A few thousand characters at most, but codes that large are hard to scan. A few hundred is a practical ceiling."], ["Can I edit the text later?", "No. Make a new code and replace the printed one."]],
  },
  wifi: {
    use: "A Wi-Fi code lets guests in a café, office, rental room or home join the network without reading a password aloud. The network name, security type and password are written into the code.",
    tips: ["Share a guest network, not the one your payment devices use.", "Place the sign where only invited people can see it.", "Print a new code whenever you change the password."],
    faq: [["Can someone read the password from the code?", "Yes. Anyone who can scan it can see the password."], ["Which security type should I pick?", "Choose WPA for WPA, WPA2 and most home WPA3 networks. Test it, because WPA3-only networks vary by phone."], ["Does it work for hidden networks?", "Yes, tick the hidden network box. Some phones still ask you to confirm."]],
  },
  email: {
    use: "An email code opens a new message with the recipient, subject and text already filled in. It suits feedback cards, support stickers and event replies.",
    tips: ["Use a shared mailbox rather than a personal address.", "Put a product or location name in the subject to sort replies.", "Keep the pre-written body short."],
    faq: [["Does scanning send the email?", "No. The person reviews it and presses send."], ["Which mail app opens?", "The default mail app on the phone."], ["Can spammers read the address?", "Anyone who scans the code can see it."]],
  },
  phone: {
    use: "A phone code puts your number into the dialler. It is useful on vehicles, shop doors, equipment labels and service stickers.",
    tips: ["Always include the country code.", "Label the code with who will answer.", "Check the number by scanning before printing."],
    faq: [["Does the phone call automatically?", "No. The person taps to start the call."], ["Can I include an extension?", "Phones handle extensions inconsistently, so print it next to the code."], ["Is there a cost?", "Generating the code is free. Normal call charges apply to the caller."]],
  },
  sms: {
    use: "An SMS code starts a text message to your number. It works for simple sign-ups, table orders and keyword campaigns where data coverage is weak.",
    tips: ["Keep the message to one SMS.", "Say what happens after sending.", "Test on both Android and iPhone."],
    faq: [["Is the message sent automatically?", "No. The person must press send."], ["Why is the message missing on some phones?", "Devices read SMS codes differently, and some fill in only the number."], ["Who pays for the text?", "The sender, at their carrier's normal rate."]],
  },
  contact: {
    use: "A contact code stores a vCard, so one scan offers to save your name, numbers, email and company. It fits business cards, name badges and email signatures.",
    tips: ["Include only details you are happy to hand to strangers.", "Fewer fields make a larger, clearer pattern on a small card.", "Print your name beside the code as a fallback."],
    faq: [["Which vCard version is used?", "Version 3.0, which current phones widely read."], ["Can I add a photo?", "No. A photo is far too large to fit reliably in a QR code."], ["Can I update my number later?", "Not in a printed code. Create a new one."]],
  },
  location: {
    use: "A location code opens a map at your entrance, stall or meeting point. Use it on invitations, delivery notes and signs where the street address is hard to find.",
    tips: ["Copy coordinates from a map by selecting the exact entrance.", "Paste your own map link if you prefer a particular map service.", "Scan the proof and check the pin before printing."],
    faq: [["Does Qivaro read my location?", "No. You type the coordinates or paste a link."], ["Which map opens?", "An OpenStreetMap page by default, or whatever your pasted link opens."], ["Does it give directions?", "The visitor can start directions from their map app or browser if it offers them."]],
  },
  youtube: {
    use: "A YouTube code takes people from a poster, package or manual straight to a video, channel or playlist, such as a setup guide or a trailer.",
    tips: ["Use public or unlisted videos.", "Say how long the video is next to the code.", "Link a playlist if you expect to add more."],
    faq: [["Does Qivaro download the video?", "No. The code contains only the link."], ["Will it open in the YouTube app?", "Usually, if the app is installed. Otherwise it opens in the browser."], ["Can I start at a certain time?", "Yes. Copy the link with the start time from YouTube's share option."]],
  },
  "social-media": {
    use: "A social code opens a public profile or page, so people can follow you from a menu, package or shop counter without searching for your name.",
    tips: ["Give each network its own labelled code.", "Copy the link from your profile's share button.", "Test while signed out to see what visitors see."],
    faq: [["Which networks work?", "Any with a public web link, including Instagram, Facebook, TikTok, LinkedIn, X, WhatsApp, Telegram and Pinterest."], ["Can one code show all my profiles?", "Only if you link to a page of your own that lists them."], ["What if I rename my account?", "The old link may break, so you would need a new code."]],
  },
  event: {
    use: "An event code carries a calendar entry with title, time and place. Add it to invitations, conference signs and class timetables.",
    tips: ["Set the time zone if anyone travels or joins online.", "Also print the date and time as text.", "Test with the phones your guests are likely to use."],
    faq: [["Do all cameras add events?", "No. Support varies. Some phones show the details as text instead."], ["Can I change the time later?", "Not inside a printed code. For changing schedules, link to a web page."], ["Can I add a reminder?", "Not in this version. Guests can set one in their calendar."]],
  },
  image: {
    use: "An image code links to a picture that is already published, such as a photo, floor plan or infographic.",
    tips: ["Use a direct, public link that does not ask for sign-in.", "Compress large images first so they load on mobile data.", "Keep the file at the same address for as long as the code is in use."],
    faq: [["Can Qivaro host my image?", "No. Publish it with a service you choose and paste the link."], ["Can the image be stored inside the code?", "No. Even small pictures are too large."], ["Does the link expire?", "That depends on the service hosting the image."]],
  },
  video: {
    use: "A video code links to footage you have already published, useful for demonstrations, property tours and course material.",
    tips: ["Choose a host that plays well on phones.", "Add captions, since many people watch without sound.", "Test on mobile data, not only on fast Wi-Fi."],
    faq: [["Can I upload a video here?", "No. Qivaro does not host files."], ["Will it play on every phone?", "Playback depends on the host and the file format."], ["Is there a length limit?", "The code holds only the link, so length depends on your video host."]],
  },
  document: {
    use: "A document code opens a PDF or shared file: a price list, manual, application form or menu.",
    tips: ["Set sharing to anyone with the link.", "Replace the file in place, if your service allows, to keep the same address.", "Keep PDFs small and readable on a phone screen."],
    faq: [["Why do people see a permission error?", "The file is still private. Change its sharing settings and test while signed out."], ["Can I protect the document?", "Use your file service's access controls. The code itself offers no protection."], ["Can I update the file?", "Yes, if the new version keeps the same link."]],
  },
  app: {
    use: "An app code sends people to your app's store listing or download page from packaging, posters or your website.",
    tips: ["Label which phones the link is for.", "For two stores, print two codes or link a page that lists both.", "Use the official store link."],
    faq: [["Can one code detect the phone type?", "Not on its own. That needs a redirect page that you host."], ["Can it install the app automatically?", "No. It opens a page where the person chooses to install."], ["Does Qivaro count downloads?", "No. Use your app store's reports."]],
  },
};
