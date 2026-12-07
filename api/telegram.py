import requests

from django.conf import settings

def send_telegram_message(photo, caption):
    url = f"https://api.telegram.org/bot{settings.TG_BOT_TOKEN}/sendPhoto"
    with photo.open('rb') as image:
        response = requests.post(
            url=url,
            data={
                'chat_id': settings.TG_CHANNEL_ID,
                'caption': caption,
                'parse_mode': 'HTML'
            },

            files={
                'photo': image
            },

            timeout=20
        )
    if response.status_code == 200 and response.json().get('ok'):
        return True
    
    print(response.status_code)
    print(response.text)
    return False