# Limitations
- Static codes only: no editing after printing, no redirects, no scan analytics.
- No file hosting, cloud sync, accounts or offline service worker.
- Text is encoded as UTF-8 without an ECI header; some old scanners may misread non-Latin text.
- Payloads use one encoding mode per code.
- Readiness checks are rules, not a guarantee. Inverted and low-contrast codes are allowed with a warning.
- PDFs with gradients or non-Latin frame text contain an image instead of vectors.
- SVG/raster frame text uses the viewer's installed fonts.
- Calendar and SMS behaviour differs between phones.

Not built: recent colors, estimated file size before download, template hover preview.
The preloader is a short branded intro, not a loading indicator; it adds up to 1.9 s on the first visit.
