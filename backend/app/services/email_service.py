"""
이메일 발송 서비스

SMTP를 사용하여 이메일을 발송합니다.
프로덕션 환경에서는 SendGrid, AWS SES, Mailgun 등을 사용하는 것을 권장합니다.
"""

import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import List, Optional
import logging

from app.core.config import settings

logger = logging.getLogger(__name__)


class EmailService:
    """이메일 발송 서비스"""

    def __init__(self):
        self.smtp_host = getattr(settings, 'SMTP_HOST', 'smtp.gmail.com')
        self.smtp_port = getattr(settings, 'SMTP_PORT', 587)
        self.smtp_user = getattr(settings, 'SMTP_USER', None)
        self.smtp_password = getattr(settings, 'SMTP_PASSWORD', None)
        self.from_email = getattr(settings, 'FROM_EMAIL', 'noreply@datco.kr')
        self.from_name = getattr(settings, 'FROM_NAME', 'DATCO PMS')

    def send_email(
        self,
        to_email: str,
        subject: str,
        html_content: str,
        text_content: Optional[str] = None
    ) -> bool:
        """
        이메일 발송

        Args:
            to_email: 수신자 이메일
            subject: 제목
            html_content: HTML 본문
            text_content: 텍스트 본문 (옵션)

        Returns:
            성공 여부
        """
        # SMTP 설정이 없으면 로그만 출력
        if not self.smtp_user or not self.smtp_password:
            logger.warning(f"SMTP not configured. Would send email to {to_email}: {subject}")
            logger.info(f"Email content:\n{html_content}")
            return True

        try:
            # 메시지 생성
            message = MIMEMultipart('alternative')
            message['Subject'] = subject
            message['From'] = f"{self.from_name} <{self.from_email}>"
            message['To'] = to_email

            # 텍스트 버전
            if text_content:
                part1 = MIMEText(text_content, 'plain', 'utf-8')
                message.attach(part1)

            # HTML 버전
            part2 = MIMEText(html_content, 'html', 'utf-8')
            message.attach(part2)

            # SMTP 서버 연결 및 발송
            with smtplib.SMTP(self.smtp_host, self.smtp_port) as server:
                server.starttls()
                server.login(self.smtp_user, self.smtp_password)
                server.send_message(message)

            logger.info(f"Email sent successfully to {to_email}")
            return True

        except Exception as e:
            logger.error(f"Failed to send email to {to_email}: {str(e)}")
            return False

    def send_notification_email(
        self,
        to_email: str,
        notification_type: str,
        title: str,
        message: str,
        link: Optional[str] = None
    ) -> bool:
        """
        알림 이메일 발송

        Args:
            to_email: 수신자 이메일
            notification_type: 알림 타입
            title: 알림 제목
            message: 알림 내용
            link: 관련 링크

        Returns:
            성공 여부
        """
        subject = f"[DATCO PMS] {title}"

        # HTML 템플릿
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                    line-height: 1.6;
                    color: #333;
                    max-width: 600px;
                    margin: 0 auto;
                    padding: 20px;
                }}
                .container {{
                    background: #ffffff;
                    border: 1px solid #e5e7eb;
                    border-radius: 8px;
                    padding: 30px;
                }}
                .header {{
                    background: linear-gradient(135deg, #0c4a6e 0%, #075985 100%);
                    color: white;
                    padding: 20px;
                    border-radius: 8px 8px 0 0;
                    margin: -30px -30px 20px -30px;
                }}
                .header h1 {{
                    margin: 0;
                    font-size: 24px;
                }}
                .content {{
                    margin: 20px 0;
                }}
                .message {{
                    background: #f9fafb;
                    border-left: 4px solid #0c4a6e;
                    padding: 15px;
                    margin: 20px 0;
                }}
                .button {{
                    display: inline-block;
                    background: #0c4a6e;
                    color: white;
                    padding: 12px 24px;
                    text-decoration: none;
                    border-radius: 6px;
                    margin: 20px 0;
                }}
                .footer {{
                    margin-top: 30px;
                    padding-top: 20px;
                    border-top: 1px solid #e5e7eb;
                    font-size: 12px;
                    color: #6b7280;
                }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>DATCO PMS</h1>
                </div>
                <div class="content">
                    <h2>{title}</h2>
                    <div class="message">
                        {message}
                    </div>
                    {f'<a href="{link}" class="button">자세히 보기</a>' if link else ''}
                </div>
                <div class="footer">
                    <p>이 이메일은 DATCO PMS 시스템에서 자동으로 발송되었습니다.</p>
                    <p>알림 설정을 변경하려면 <a href="{settings.FRONTEND_URL}/settings/notifications">여기</a>를 클릭하세요.</p>
                </div>
            </div>
        </body>
        </html>
        """

        # 텍스트 버전
        text_content = f"""
        DATCO PMS 알림

        {title}

        {message}

        {f'자세히 보기: {link}' if link else ''}

        ---
        이 이메일은 DATCO PMS 시스템에서 자동으로 발송되었습니다.
        """

        return self.send_email(to_email, subject, html_content, text_content)


# 싱글톤 인스턴스
email_service = EmailService()
