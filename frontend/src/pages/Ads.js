import { isAuthenticated, getUser } from '../utils/auth.js';
import { adsAPI, mediaAPI } from '../utils/api.js';
import { Icons } from '../utils/icons.js';

const DISTRICTS = [
  'Aveiro', 'Beja', 'Braga', 'Bragança', 'Castelo Branco', 'Coimbra',
  'Évora', 'Faro', 'Guarda', 'Leiria', 'Lisboa', 'Portalegre',
  'Porto', 'Santarém', 'Setúbal', 'Viana do Castelo', 'Vila Real', 'Viseu', 'Açores', 'Madeira'
];

const PRICING = {
  national: {
    monthlyPrice: 150, // €150/mês fixo
    description: 'Anúncio visível em todo o território português',
    guarantee: 'Garantimos exibição em todas as visualizações do feed e sidebar durante o período contratado',
    features: [
      'Exibição em todas as páginas nacionais',
      'Posição destacada no feed',
      'Estatísticas detalhadas de performance',
      'Sem limite de impressões'
    ]
  },
  district: {
    monthlyPrice: 75, // €75/mês fixo
    description: 'Anúncio visível apenas no distrito selecionado',
    guarantee: 'Garantimos exibição em todas as visualizações do distrito selecionado durante o período contratado',
    features: [
      'Exibição no distrito escolhido',
      'Posição destacada no feed',
      'Estatísticas detalhadas de performance',
      'Sem limite de impressões'
    ]
  }
};

export class AdsPage {
  static render() {
    const isAuth = isAuthenticated();
    const user = getUser();

    if (!isAuth) {
      return `
        <div class="container" style="max-width: 900px; margin: 3rem auto; padding: 2rem;">
          <div style="text-align: center; margin-bottom: 3rem;">
            <h1 style="margin-bottom: 1rem; font-size: 2rem;">Anunciar no OPSTOP</h1>
            <p style="color: var(--text-secondary); font-size: 1.125rem; max-width: 600px; margin: 0 auto;">
              Atinge milhares de condutores em Portugal. Publicidade direcionada por distrito ou nacional.
            </p>
          </div>
          
          ${this.renderPricingInfo()}
          ${this.renderHowItWorks()}
          ${this.renderPolicy()}
          
          <div style="text-align: center; margin-top: 3rem; padding: 2rem; background: var(--bg-secondary); border-radius: var(--radius);">
            <h2 style="margin-bottom: 1rem;">Pronto para começar?</h2>
            <p style="color: var(--text-secondary); margin-bottom: 1.5rem;">
              Regista-te como anunciante para criar o teu primeiro anúncio
            </p>
            <button class="btn btn-primary btn-lg" onclick="document.dispatchEvent(new CustomEvent('modal:open', { detail: { modal: 'auth' } }))">
              Criar Conta de Anunciante
            </button>
          </div>
        </div>
      `;
    }

    // Check if user is advertiser or admin
    if (user?.role !== 'advertiser' && user?.role !== 'admin') {
      return `
        <div class="container" style="max-width: 900px; margin: 3rem auto; padding: 2rem;">
          <div style="text-align: center; margin-bottom: 3rem;">
            <h1 style="margin-bottom: 1rem;">Conta de Anunciante Necessária</h1>
            <p style="color: var(--text-secondary); margin-bottom: 2rem;">
              Para criar anúncios, precisas de uma conta de anunciante. Contacta-nos para mais informações.
            </p>
            <a href="/" class="btn btn-primary">Voltar ao Feed</a>
          </div>
          
          ${this.renderPricingInfo()}
          ${this.renderHowItWorks()}
          ${this.renderPolicy()}
        </div>
      `;
    }

    return `
      <div class="container" style="max-width: 1000px; margin: 2rem auto; padding: 2rem;">
        <div style="text-align: center; margin-bottom: 3rem;">
          <h1 style="margin-bottom: 1rem; font-size: 2rem;">Criar Novo Anúncio</h1>
          <p style="color: var(--text-secondary);">
            Preenche o formulário abaixo para submeter o teu anúncio. Será revisto e aprovado pela nossa equipa.
          </p>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; margin-bottom: 3rem;">
          ${this.renderPricingCard('national', 'Nacional', PRICING.national)}
          ${this.renderPricingCard('district', 'Por Distrito', PRICING.district)}
        </div>

        ${this.renderPolicy()}

        <form id="ad-form" style="background: var(--bg-primary); padding: 2rem; border-radius: var(--radius); border: 1px solid var(--border);">
          <h2 style="margin-bottom: 1.5rem;">Formulário de Anúncio</h2>
          
          <div style="display: grid; gap: 1.5rem;">
            <div class="form-group">
              <label class="form-label">Título do Anúncio *</label>
              <input type="text" class="input" id="ad-title" required placeholder="Ex: Oferta Especial - 20% Desconto">
              <small style="color: var(--text-secondary); display: block; margin-top: 0.25rem;">
                Título curto e apelativo (máx. 100 caracteres)
              </small>
            </div>

            <div class="form-group">
              <label class="form-label">Descrição *</label>
              <textarea class="input" id="ad-description" required rows="4" placeholder="Descreve o teu produto, serviço ou oferta de forma clara e atrativa..."></textarea>
              <small style="color: var(--text-secondary); display: block; margin-top: 0.25rem;">
                Descrição detalhada do anúncio (máx. 500 caracteres)
              </small>
            </div>

            <div class="form-group">
              <label class="form-label">URL de Destino *</label>
              <input type="url" class="input" id="ad-link" required placeholder="https://exemplo.com/oferta">
              <small style="color: var(--text-secondary); display: block; margin-top: 0.25rem;">
                Link para onde os utilizadores serão redirecionados ao clicar no anúncio
              </small>
            </div>

            <div class="form-group">
              <label class="form-label">Imagem do Anúncio *</label>
              <input type="file" class="input" id="ad-image" accept="image/*" required>
              <small style="color: var(--text-secondary); display: block; margin-top: 0.25rem;">
                Formatos aceites: JPG, PNG. Tamanho recomendado: 1200x600px. Tamanho máximo: 2MB
              </small>
              <div id="image-preview" style="margin-top: 1rem; display: none;">
                <img id="preview-img" src="" alt="Preview" style="max-width: 100%; max-height: 300px; border-radius: var(--radius-sm); border: 1px solid var(--border);">
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;">
              <div class="form-group">
                <label class="form-label">Tipo de Anúncio *</label>
                <select class="input" id="ad-target-type" required>
                  <option value="national">Nacional (Todo o País)</option>
                  <option value="district">Por Distrito</option>
                </select>
                <small style="color: var(--text-secondary); display: block; margin-top: 0.25rem;" id="target-type-info">
                  ${PRICING.national.description}
                </small>
              </div>

              <div class="form-group" id="district-select-group" style="display: none;">
                <label class="form-label">Distrito *</label>
                <select class="input" id="ad-district">
                  <option value="">Seleciona um distrito</option>
                  ${DISTRICTS.map(district => `
                    <option value="${district}">${district}</option>
                  `).join('')}
                </select>
              </div>
            </div>

            <div style="background: var(--primary-light); padding: 1rem; border-radius: var(--radius-sm); border-left: 3px solid var(--primary);">
              <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.25rem;">Investimento Mensal:</div>
              <div style="font-size: 1.5rem; font-weight: 700; color: var(--primary-dark);">
                €<span id="monthly-price">${PRICING.national.monthlyPrice}</span>/mês
              </div>
              <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 0.25rem;" id="pricing-description">
                ${PRICING.national.guarantee}
              </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;">
              <div class="form-group">
                <label class="form-label">Data de Início *</label>
                <input type="date" class="input" id="ad-start-date" min="${new Date().toISOString().split('T')[0]}" required>
                <small style="color: var(--text-secondary); display: block; margin-top: 0.25rem;">
                  Data em que o anúncio deve começar a ser exibido
                </small>
              </div>

              <div class="form-group">
                <label class="form-label">Duração (meses) *</label>
                <select class="input" id="ad-duration" required>
                  <option value="1">1 mês</option>
                  <option value="3">3 meses</option>
                  <option value="6">6 meses</option>
                  <option value="12">12 meses</option>
                </select>
                <small style="color: var(--text-secondary); display: block; margin-top: 0.25rem;">
                  Período de exibição do anúncio
                </small>
              </div>
            </div>

            <div style="background: var(--bg-secondary); padding: 1.5rem; border-radius: var(--radius-sm);">
              <h3 style="margin-bottom: 1rem; font-size: 1.125rem;">Informações de Contacto</h3>
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
                <div class="form-group">
                  <label class="form-label">Nome do Anunciante *</label>
                  <input type="text" class="input" id="ad-advertiser-name" required placeholder="Nome da Empresa">
                </div>
                <div class="form-group">
                  <label class="form-label">Email de Contacto *</label>
                  <input type="email" class="input" id="ad-advertiser-email" required value="${user?.email || ''}" placeholder="contacto@empresa.com">
                </div>
              </div>
            </div>

            <div id="ad-status" style="display: none; padding: 1rem; border-radius: var(--radius-sm); margin-top: 1rem;"></div>

            <div style="display: flex; gap: 1rem; margin-top: 1rem;">
              <button type="submit" class="btn btn-primary" style="flex: 1;">
                Submeter Anúncio para Aprovação
              </button>
              <a href="/advertiser-dashboard" class="btn btn-ghost">
                Ver Meus Anúncios
              </a>
            </div>
          </div>
        </form>
      </div>
    `;
  }

  static renderPricingCard(type, title, pricing) {
    return `
      <div style="background: var(--bg-primary); padding: 1.5rem; border-radius: var(--radius); border: 2px solid var(--border);">
        <h3 style="margin-bottom: 0.5rem; font-size: 1.25rem;">${title}</h3>
        <div style="font-size: 2rem; font-weight: 700; color: var(--primary); margin: 1rem 0;">
          €${pricing.monthlyPrice}<span style="font-size: 1rem; color: var(--text-secondary);">/mês</span>
        </div>
        <p style="color: var(--text-secondary); margin-bottom: 1rem; font-size: 0.875rem;">
          ${pricing.description}
        </p>
        <ul style="list-style: none; padding: 0; margin: 0; font-size: 0.875rem; color: var(--text-secondary);">
          ${pricing.features.map(feature => `
            <li style="padding: 0.25rem 0;">✓ ${feature}</li>
          `).join('')}
        </ul>
      </div>
    `;
  }

  static renderPricingInfo() {
    return `
      <div style="background: var(--bg-primary); padding: 2rem; border-radius: var(--radius); border: 1px solid var(--border); margin-bottom: 2rem;">
        <h2 style="margin-bottom: 1.5rem; text-align: center;">Preços e Valores</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem;">
          ${this.renderPricingCard('national', 'Anúncio Nacional', PRICING.national)}
          ${this.renderPricingCard('district', 'Anúncio por Distrito', PRICING.district)}
        </div>
      </div>
    `;
  }

  static renderHowItWorks() {
    return `
      <div style="background: var(--bg-primary); padding: 2rem; border-radius: var(--radius); border: 1px solid var(--border); margin-bottom: 2rem;">
        <h2 style="margin-bottom: 1.5rem; text-align: center;">Como Funciona</h2>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 2rem;">
          <div style="text-align: center;">
            <div style="width: 60px; height: 60px; background: var(--primary-light); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem; font-size: 1.5rem; font-weight: 700; color: var(--primary);">
              1
            </div>
            <h3 style="margin-bottom: 0.5rem; font-size: 1.125rem;">Cria o Anúncio</h3>
            <p style="color: var(--text-secondary); font-size: 0.875rem;">
              Preenche o formulário com título, descrição, imagem e URL de destino.
            </p>
          </div>
          <div style="text-align: center;">
            <div style="width: 60px; height: 60px; background: var(--primary-light); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem; font-size: 1.5rem; font-weight: 700; color: var(--primary);">
              2
            </div>
            <h3 style="margin-bottom: 0.5rem; font-size: 1.125rem;">Define Alcance</h3>
            <p style="color: var(--text-secondary); font-size: 0.875rem;">
              Escolhe se queres anunciar a nível nacional ou apenas num distrito específico.
            </p>
          </div>
          <div style="text-align: center;">
            <div style="width: 60px; height: 60px; background: var(--primary-light); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem; font-size: 1.5rem; font-weight: 700; color: var(--primary);">
              3
            </div>
            <h3 style="margin-bottom: 0.5rem; font-size: 1.125rem;">Aprovação</h3>
            <p style="color: var(--text-secondary); font-size: 0.875rem;">
              A nossa equipa revê e aprova o anúncio (geralmente em 24-48h).
            </p>
          </div>
          <div style="text-align: center;">
            <div style="width: 60px; height: 60px; background: var(--primary-light); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem; font-size: 1.5rem; font-weight: 700; color: var(--primary);">
              4
            </div>
            <h3 style="margin-bottom: 0.5rem; font-size: 1.125rem;">Publicação</h3>
            <p style="color: var(--text-secondary); font-size: 0.875rem;">
              O anúncio é publicado e começa a gerar impressões e cliques.
            </p>
          </div>
        </div>
      </div>
    `;
  }

  static renderPolicy() {
    return `
      <div style="background: var(--warning-bg, #fef3c7); padding: 1.5rem; border-radius: var(--radius); border-left: 4px solid var(--warning, #f59e0b); margin-bottom: 2rem;">
        <h3 style="margin-bottom: 0.75rem; color: var(--warning-dark, #92400e); display: flex; align-items: center; gap: 0.5rem;">
          <span style="display: inline-flex; align-items: center;">${Icons.alert}</span> Política de Publicidade
        </h3>
        <ul style="color: var(--text-primary); line-height: 1.8; padding-left: 1.5rem; margin: 0;">
          <li><strong>Investimento Fixo Mensal:</strong> O pagamento é mensal e fixo, independentemente do número de visitantes.</li>
          <li><strong>Garantia de Exibição:</strong> Garantimos que o teu anúncio aparece em todas as visualizações relevantes durante o período contratado.</li>
          <li><strong>Sem Garantia de Visitantes:</strong> Não garantimos um número mínimo de visitantes ou impressões, pois isso varia consoante o tráfego do site.</li>
          <li><strong>Estatísticas Detalhadas:</strong> Terás acesso a um painel completo com todas as estatísticas de impressões, cliques e performance.</li>
          <li><strong>Renovação Automática:</strong> A assinatura renova automaticamente a cada mês até cancelares.</li>
        </ul>
      </div>
      
      <div style="background: var(--info-bg, #dbeafe); padding: 1.5rem; border-radius: var(--radius); border-left: 4px solid var(--info, #3b82f6); margin-bottom: 2rem;">
        <h3 style="margin-bottom: 0.75rem; color: var(--info-dark, #1e40af); display: flex; align-items: center; gap: 0.5rem;">
          <span style="display: inline-flex; align-items: center;">${Icons.clipboard}</span> Tipos de Publicidade Permitidos
        </h3>
        <div style="color: var(--text-primary); line-height: 1.8;">
          <p style="margin-bottom: 1rem;"><strong>Publicidade permitida (relacionada com automóveis):</strong></p>
          <ul style="padding-left: 1.5rem; margin-bottom: 1rem;">
            <li>Seguros automóveis</li>
            <li>Oficinas e reparação automóvel</li>
            <li>Venda de veículos</li>
            <li>Peças e acessórios automóveis</li>
            <li>Combustíveis e postos de abastecimento</li>
            <li>Estacionamentos</li>
            <li>Lava-jatos</li>
            <li>Serviços de reboque</li>
            <li>Escolas de condução</li>
            <li>Outros serviços relacionados com automóveis</li>
          </ul>
          <p style="margin-top: 1rem; padding: 0.75rem; background: var(--bg-primary); border-radius: var(--radius-sm);">
            <strong style="display: inline-flex; align-items: center; gap: 0.25rem;">${Icons.alert} Restrição:</strong> Publicidade não relacionada com automóveis não é permitida por padrão. 
            No entanto, podem ser abertas <strong>exceções</strong> mediante análise caso a caso. 
            Contacta-nos antes de submeter o anúncio se tiveres dúvidas.
          </p>
        </div>
      </div>
    `;
  }

  static init() {
    const targetTypeSelect = document.getElementById('ad-target-type');
    const districtGroup = document.getElementById('district-select-group');
    const districtSelect = document.getElementById('ad-district');
    const targetTypeInfo = document.getElementById('target-type-info');
    const monthlyPrice = document.getElementById('monthly-price');
    const pricingDescription = document.getElementById('pricing-description');
    const imageInput = document.getElementById('ad-image');
    const imagePreview = document.getElementById('image-preview');
    const previewImg = document.getElementById('preview-img');

    // Target type change handler
    if (targetTypeSelect && districtGroup) {
      targetTypeSelect.addEventListener('change', (e) => {
        const type = e.target.value;
        const pricing = type === 'district' ? PRICING.district : PRICING.national;
        
        if (type === 'district') {
          districtGroup.style.display = 'block';
          districtSelect.required = true;
        } else {
          districtGroup.style.display = 'none';
          districtSelect.required = false;
        }
        
        if (targetTypeInfo) {
          targetTypeInfo.textContent = pricing.description;
        }
        if (monthlyPrice) {
          monthlyPrice.textContent = pricing.monthlyPrice;
        }
        if (pricingDescription) {
          pricingDescription.textContent = pricing.guarantee;
        }
      });
    }

    // Image preview
    if (imageInput && imagePreview && previewImg) {
      imageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            previewImg.src = event.target.result;
            imagePreview.style.display = 'block';
          };
          reader.readAsDataURL(file);
        } else {
          imagePreview.style.display = 'none';
        }
      });
    }

    // Form submission
    const form = document.getElementById('ad-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.submitAd();
      });
    }
  }

  static async submitAd() {
    const statusEl = document.getElementById('ad-status');
    const submitBtn = document.querySelector('#ad-form button[type="submit"]');
    
    try {
      submitBtn.disabled = true;
      submitBtn.textContent = 'A submeter...';
      if (statusEl) statusEl.style.display = 'none';

      const targetType = document.getElementById('ad-target-type').value;
      const startDate = document.getElementById('ad-start-date').value;
      const duration = parseInt(document.getElementById('ad-duration').value);
      const pricing = targetType === 'district' ? PRICING.district : PRICING.national;

      if (!startDate) {
        throw new Error('A data de início é obrigatória');
      }

      // Calculate end date
      const start = new Date(startDate);
      const end = new Date(start);
      end.setMonth(end.getMonth() + duration);

      const formData = {
        title: document.getElementById('ad-title').value,
        description: document.getElementById('ad-description').value,
        linkUrl: document.getElementById('ad-link').value,
        targetType: targetType,
        targetDistrict: targetType === 'district' ? document.getElementById('ad-district').value : null,
        startDate: startDate,
        endDate: end.toISOString().split('T')[0],
        advertiserName: document.getElementById('ad-advertiser-name').value,
        advertiserEmail: document.getElementById('ad-advertiser-email').value,
        monthlyPrice: pricing.monthlyPrice,
        duration: duration
      };

      // Upload image
      const imageInput = document.getElementById('ad-image');
      if (!imageInput.files || imageInput.files.length === 0) {
        throw new Error('A imagem do anúncio é obrigatória');
      }

      const file = imageInput.files[0];
      if (file.size > 2 * 1024 * 1024) {
        throw new Error('A imagem não pode ter mais de 2MB');
      }

      const uploadResult = await mediaAPI.upload(file, undefined, 'ads');
      formData.imageUrl = uploadResult.fileId;

      // Submit ad
      await adsAPI.create(formData);

      if (statusEl) {
        statusEl.style.display = 'block';
        statusEl.style.background = 'var(--success-bg, #d1fae5)';
        statusEl.style.color = 'var(--success, #10b981)';
        statusEl.style.border = '1px solid var(--success, #10b981)';
        statusEl.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 0.25rem;">${Icons.check}</span> Anúncio submetido com sucesso! Aguarda aprovação do administrador (geralmente em 24-48h).`;
      }

      // Reset form
      document.getElementById('ad-form').reset();
      const imagePreview = document.getElementById('image-preview');
      if (imagePreview) imagePreview.style.display = 'none';
      
      // Redirect to dashboard after 3 seconds
      setTimeout(() => {
        window.location.hash = '#advertiser-dashboard';
        window.location.reload();
      }, 3000);
    } catch (error) {
      if (statusEl) {
        statusEl.style.display = 'block';
        statusEl.style.background = 'var(--danger-bg, #fee2e2)';
        statusEl.style.color = 'var(--danger, #ef4444)';
        statusEl.style.border = '1px solid var(--danger, #ef4444)';
        statusEl.innerHTML = `<span style="display: inline-flex; align-items: center; gap: 0.25rem;">${Icons.x}</span> Erro ao submeter anúncio: ` + (error.error || error.message);
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submeter Anúncio para Aprovação';
    }
  }
}
