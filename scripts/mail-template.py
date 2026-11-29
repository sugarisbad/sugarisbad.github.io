"""Rebuild the downloadable HTML draft using the published signature and icon."""
from email import policy
from email.message import EmailMessage
from pathlib import Path

public = Path(__file__).resolve().parents[1] / "public"
mail = public / "mail"
signature = (mail / "signature.html").read_text(encoding="utf-8")
signature = signature.split("<body>", 1)[1].split("</body>", 1)[0]
cid = "brand-mark@opsmith.ru"
signature = signature.replace("https://opsmith.ru/icon-192.png", f"cid:{cid}")

msg = EmailMessage(policy=policy.SMTP)
msg["From"] = "Данила · OPSMITH <contact@opsmith.ru>"
msg["Subject"] = "OPSMITH — шаблон письма"
msg["X-Unsent"] = "1"
msg.set_content("Здравствуйте!\n\n\nС уважением,\nДанила · OPSMITH\ncontact@opsmith.ru\nhttps://opsmith.ru/")
msg.add_alternative(
    '<html lang="ru"><body style="font:16px/1.5 Arial,Helvetica,sans-serif;">'
    '<p>Здравствуйте!</p><p><br></p><p>С уважением,</p>'
    + signature + "</body></html>",
    subtype="html",
)
related = msg.get_payload()[-1]
related.add_related(
    (public / "icon-192.png").read_bytes(),
    maintype="image", subtype="png", cid=f"<{cid}>", disposition="inline",
)
related.set_boundary("opsmith-inline-mark")
msg.set_boundary("opsmith-mail-alternatives")
(mail / "template.eml").write_bytes(msg.as_bytes())
