export class ConditionsPage {
  static render() {
    return `
      <div class="container" style="max-width: 800px; margin: 2rem auto; padding: 2rem;">
        <h1 style="margin-bottom: 2rem;">Condições de Utilização</h1>
        
        <section style="margin-bottom: 2rem;">
          <h2>1. Elegibilidade</h2>
          <p>Para utilizar o OPSTOP, deves:</p>
          <ul>
            <li>Ter pelo menos 18 anos de idade</li>
            <li>Ter capacidade legal para celebrar contratos</li>
            <li>Fornecer informações verdadeiras e precisas</li>
          </ul>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>2. Conta de Utilizador</h2>
          <p>És responsável por:</p>
          <ul>
            <li>Manter a confidencialidade da tua palavra-passe</li>
            <li>Todas as atividades que ocorram sob a tua conta</li>
            <li>Notificar-nos imediatamente de qualquer uso não autorizado</li>
          </ul>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>3. Conteúdo do Utilizador</h2>
          <p>Ao publicar conteúdo no OPSTOP:</p>
          <ul>
            <li>Garantes que tens o direito de partilhar o conteúdo</li>
            <li>Concordas que o conteúdo não viola direitos de terceiros</li>
            <li>Reconheces que o conteúdo pode ser moderado ou removido</li>
          </ul>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>4. Condutas Proibidas</h2>
          <p>É proibido:</p>
          <ul>
            <li>Publicar informações falsas ou enganosas</li>
            <li>Spam ou conteúdo promocional não autorizado</li>
            <li>Assédio ou comportamento abusivo</li>
            <li>Violar leis ou regulamentos aplicáveis</li>
          </ul>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>5. Subscrições</h2>
          <p>As subscrições Premium são renovadas automaticamente. Podes cancelar a qualquer momento através do teu perfil.</p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>6. Rescisão</h2>
          <p>Reservamo-nos o direito de suspender ou encerrar a tua conta se violares estas condições.</p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>7. Limitação de Responsabilidade</h2>
          <p>O OPSTOP não será responsável por danos indiretos, incidentais ou consequenciais resultantes do uso ou incapacidade de usar o serviço.</p>
        </section>

        <div style="margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--border);">
          <p style="color: var(--text-secondary); font-size: 0.875rem;">
            Última atualização: ${new Date().toLocaleDateString('pt-PT')}
          </p>
        </div>
      </div>
    `;
  }
}

