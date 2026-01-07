export class ModeratorGuidePage {
  static render() {
    return `
      <div class="container" style="max-width: 900px; margin: 2rem auto; padding: 2rem;">
        <h1 style="margin-bottom: 2rem;">Guia do Moderador</h1>
        
        <section style="margin-bottom: 2rem;">
          <h2>O que é um Moderador?</h2>
          <p>
            Os moderadores são membros da comunidade que ajudam a manter a qualidade e segurança 
            do conteúdo no OPSTOP. Trabalham em conjunto com a administração para garantir que 
            a plataforma permanece útil e segura para todos os utilizadores.
          </p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>Funções e Responsabilidades</h2>
          
          <h3 style="margin-top: 1.5rem; color: var(--primary);">O que Podes Fazer:</h3>
          <ul style="list-style: disc; padding-left: 1.5rem; margin-top: 0.5rem;">
            <li><strong>Revisar Denúncias:</strong> Analisar denúncias de conteúdo inapropriado, spam ou ofensivo</li>
            <li><strong>Aprovar/Rejeitar Conteúdo:</strong> Decidir se publicações ou comentários devem ser mantidos ou removidos</li>
            <li><strong>Moderar o Teu Distrito:</strong> Focar na moderação de conteúdo relacionado com o teu distrito</li>
            <li><strong>Manter a Qualidade:</strong> Garantir que as informações partilhadas são úteis e precisas</li>
            <li><strong>Comunicar com Utilizadores:</strong> Explicar decisões de moderação quando necessário</li>
            <li><strong>Aceder ao Painel de Moderação:</strong> Ter acesso a ferramentas de moderação dedicadas</li>
          </ul>

          <h3 style="margin-top: 1.5rem; color: var(--danger);">O que NÃO Podes Fazer:</h3>
          <ul style="list-style: disc; padding-left: 1.5rem; margin-top: 0.5rem;">
            <li><strong>Banir Utilizadores Permanentemente:</strong> Apenas administradores podem banir utilizadores</li>
            <li><strong>Alterar Configurações do Sistema:</strong> Não tens acesso a configurações administrativas</li>
            <li><strong>Moderar Fora do Teu Distrito:</strong> Foca-te no distrito atribuído (exceto se fores admin)</li>
            <li><strong>Remover Conteúdo Sem Justificação:</strong> Todas as ações devem ter uma razão válida</li>
            <li><strong>Abusar do Poder:</strong> Não uses a moderação para benefício pessoal ou vingança</li>
            <li><strong>Ignorar Denúncias:</strong> Deves revisar todas as denúncias relevantes no teu distrito</li>
          </ul>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>Diretrizes de Moderação</h2>
          
          <h3 style="margin-top: 1rem;">Quando Aprovar:</h3>
          <ul style="list-style: disc; padding-left: 1.5rem;">
            <li>Conteúdo útil e informativo</li>
            <li>Informações precisas sobre trânsito</li>
            <li>Denúncias válidas e bem fundamentadas</li>
            <li>Conteúdo que respeita as regras da comunidade</li>
          </ul>

          <h3 style="margin-top: 1rem;">Quando Rejeitar/Remover:</h3>
          <ul style="list-style: disc; padding-left: 1.5rem;">
            <li>Spam ou conteúdo promocional não autorizado</li>
            <li>Informações falsas ou enganosas</li>
            <li>Conteúdo ofensivo, difamatório ou ilegal</li>
            <li>Assédio ou comportamento abusivo</li>
            <li>Conteúdo duplicado ou irrelevante</li>
          </ul>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>Processo de Moderação</h2>
          <ol style="list-style: decimal; padding-left: 1.5rem;">
            <li><strong>Receber Denúncia:</strong> Uma denúncia é submetida por um utilizador</li>
            <li><strong>Analisar:</strong> Revisa o conteúdo denunciado e o motivo da denúncia</li>
            <li><strong>Verificar:</strong> Confirma se a denúncia é válida e se o conteúdo viola as regras</li>
            <li><strong>Decidir:</strong> Aprova ou rejeita a denúncia e, se necessário, remove o conteúdo</li>
            <li><strong>Documentar:</strong> Regista a decisão e o motivo (quando aplicável)</li>
          </ol>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>Boas Práticas</h2>
          <ul style="list-style: disc; padding-left: 1.5rem;">
            <li>Seja justo e imparcial nas decisões</li>
            <li>Comunique claramente quando necessário</li>
            <li>Mantenha a consistência nas decisões</li>
            <li>Respeite a privacidade dos utilizadores</li>
            <li>Colabore com outros moderadores e administradores</li>
            <li>Reporta situações complexas aos administradores</li>
          </ul>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>Limitações</h2>
          <p>
            Como moderador, tens poderes limitados ao teu distrito e às funções de moderação. 
            Se encontrares situações que requerem ação administrativa (como banir utilizadores, 
            alterar configurações, etc.), deves contactar um administrador.
          </p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>Suporte</h2>
          <p>
            Se tiveres questões sobre moderação ou precisares de ajuda, podes contactar os 
            administradores através dos canais disponíveis na plataforma.
          </p>
        </section>

        <div style="margin-top: 3rem; padding: 1.5rem; background: var(--bg-secondary); border-radius: var(--radius-md);">
          <h3 style="margin-bottom: 0.5rem;">Interessado em ser Moderador?</h3>
          <p style="color: var(--text-secondary); margin-bottom: 1rem;">
            Se queres ajudar a manter a qualidade da comunidade, candidata-te a moderador do teu distrito.
          </p>
          <a href="/moderator-application" class="btn btn-primary">Candidatar-me a Moderador</a>
        </div>
      </div>
    `;
  }
}

