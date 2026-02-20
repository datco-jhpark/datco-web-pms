"""
PDF 생성 서비스

WeasyPrint를 사용하여 HTML/CSS를 PDF로 변환합니다.
"""

from weasyprint import HTML, CSS
from jinja2 import Template
from datetime import datetime
from typing import Optional
import os


class PDFService:
    """PDF 생성 서비스"""

    def __init__(self):
        self.template_dir = os.path.join(os.path.dirname(__file__), '../templates/pdf')
        os.makedirs(self.template_dir, exist_ok=True)

    def _render_template(self, template_name: str, context: dict) -> str:
        """템플릿 렌더링"""
        template_path = os.path.join(self.template_dir, template_name)

        if not os.path.exists(template_path):
            raise FileNotFoundError(f"Template not found: {template_name}")

        with open(template_path, 'r', encoding='utf-8') as f:
            template = Template(f.read())

        return template.render(**context)

    def _generate_pdf_from_html(self, html_content: str) -> bytes:
        """HTML을 PDF로 변환"""
        pdf_file = HTML(string=html_content).write_pdf()
        return pdf_file

    def generate_estimate_pdf(
        self,
        estimate: dict,
        project: dict,
        item: dict,
        supplier: dict,
        client: dict
    ) -> bytes:
        """
        견적서 PDF 생성

        Args:
            estimate: 견적 정보
            project: 프로젝트 정보
            item: 아이템 정보
            supplier: 공급사 정보
            client: 클라이언트 정보

        Returns:
            PDF 바이트 데이터
        """
        context = {
            'estimate': estimate,
            'project': project,
            'item': item,
            'supplier': supplier,
            'client': client,
            'generated_at': datetime.now().strftime('%Y년 %m월 %d일')
        }

        html_content = self._render_template('estimate.html', context)
        return self._generate_pdf_from_html(html_content)

    def generate_contract_pdf(
        self,
        contract: dict,
        estimate: dict,
        project: dict,
        item: dict,
        supplier: dict,
        client: dict
    ) -> bytes:
        """
        계약서 PDF 생성

        Args:
            contract: 계약 정보
            estimate: 견적 정보
            project: 프로젝트 정보
            item: 아이템 정보
            supplier: 공급사 정보
            client: 클라이언트 정보

        Returns:
            PDF 바이트 데이터
        """
        context = {
            'contract': contract,
            'estimate': estimate,
            'project': project,
            'item': item,
            'supplier': supplier,
            'client': client,
            'generated_at': datetime.now().strftime('%Y년 %m월 %d일')
        }

        html_content = self._render_template('contract.html', context)
        return self._generate_pdf_from_html(html_content)

    def generate_invoice_pdf(
        self,
        payment: dict,
        contract: dict,
        estimate: dict,
        project: dict,
        item: dict,
        supplier: dict,
        client: dict
    ) -> bytes:
        """
        청구서/인보이스 PDF 생성

        Args:
            payment: 결제 정보
            contract: 계약 정보
            estimate: 견적 정보
            project: 프로젝트 정보
            item: 아이템 정보
            supplier: 공급사 정보
            client: 클라이언트 정보

        Returns:
            PDF 바이트 데이터
        """
        context = {
            'payment': payment,
            'contract': contract,
            'estimate': estimate,
            'project': project,
            'item': item,
            'supplier': supplier,
            'client': client,
            'generated_at': datetime.now().strftime('%Y년 %m월 %d일')
        }

        html_content = self._render_template('invoice.html', context)
        return self._generate_pdf_from_html(html_content)


# 싱글톤 인스턴스
pdf_service = PDFService()
