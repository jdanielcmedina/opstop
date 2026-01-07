export class CookiesPage {
  static render() {
    return `
      <div class="container" style="max-width: 800px; margin: 2rem auto; padding: 2rem;">
        <h1 style="margin-bottom: 2rem;">Política de Cookies</h1>
        
        <section style="margin-bottom: 2rem;">
          <h2>1. O que são Cookies?</h2>
          <p>Os cookies são pequenos ficheiros de texto que são colocados no teu dispositivo quando visitas um website. São amplamente utilizados para fazer os websites funcionarem de forma mais eficiente.</p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>2. Como Utilizamos Cookies</h2>
          <p>O OPSTOP utiliza cookies para:</p>
          <ul>
            <li><strong>Autenticação:</strong> Manter a tua sessão ativa</li>
            <li><strong>Preferências:</strong> Guardar as tuas preferências (tema claro/escuro, modo de visualização)</li>
            <li><strong>Funcionalidade:</strong> Melhorar a experiência de utilização</li>
            <li><strong>Análise:</strong> Compreender como utilizas o website (anónimo)</li>
          </ul>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>3. Tipos de Cookies</h2>
          
          <h3 style="margin-top: 1rem;">Cookies Essenciais</h3>
          <p>Estes cookies são necessários para o funcionamento do website. Sem eles, algumas funcionalidades não estarão disponíveis.</p>
          
          <h3 style="margin-top: 1rem;">Cookies de Preferências</h3>
          <p>Permitem que o website se lembre das tuas escolhas (como tema ou idioma) para proporcionar uma experiência mais personalizada.</p>
          
          <h3 style="margin-top: 1rem;">Cookies de Análise</h3>
          <p>Ajudam-nos a compreender como os visitantes interagem com o website, fornecendo informações sobre áreas visitadas, tempo de permanência, etc.</p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>4. Cookies de Terceiros</h2>
          <p>Alguns cookies podem ser colocados por serviços de terceiros, como:</p>
          <ul>
            <li>Serviços de análise (Google Analytics, etc.)</li>
            <li>Redes sociais (se integradas)</li>
            <li>Publicidade (apenas para utilizadores com plano gratuito)</li>
          </ul>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>5. Gestão de Cookies</h2>
          <p>Podes gerir ou eliminar cookies através das definições do teu navegador. No entanto, se desativares os cookies, algumas funcionalidades do website podem não funcionar corretamente.</p>
          
          <h3 style="margin-top: 1rem;">Como desativar cookies:</h3>
          <ul>
            <li><strong>Chrome:</strong> Definições > Privacidade e segurança > Cookies</li>
            <li><strong>Firefox:</strong> Opções > Privacidade e Segurança > Cookies e Dados do Site</li>
            <li><strong>Safari:</strong> Preferências > Privacidade > Cookies</li>
          </ul>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>6. Consentimento</h2>
          <p>Ao continuar a utilizar o OPSTOP após veres o aviso de cookies, estás a consentir o uso de cookies de acordo com esta política.</p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>7. Alterações a esta Política</h2>
          <p>Podemos atualizar esta Política de Cookies periodicamente. Recomendamos que revises esta página regularmente.</p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>8. Contacto</h2>
          <p>Se tiveres questões sobre a nossa utilização de cookies, contacta-nos através dos canais disponíveis na plataforma.</p>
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

