export class AboutPage {
  static render() {
    return `
      <div class="container" style="max-width: 800px; margin: 2rem auto; padding: 2rem;">
        <h1 style="margin-bottom: 2rem;">Sobre o OPSTOP</h1>
        
        <section style="margin-bottom: 2rem;">
          <h2>O que é o OPSTOP?</h2>
          <p>
            O OPSTOP é uma plataforma comunitária criada por e para condutores portugueses. 
            O nosso objetivo é facilitar a partilha de informações relevantes sobre o trânsito, 
            ajudando a comunidade a estar mais informada e segura nas estradas.
          </p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>Missão</h2>
          <p>
            Criar uma comunidade colaborativa onde os condutores podem partilhar informações 
            em tempo real sobre operações STOP, acidentes, condicionamentos de trânsito e outras 
            situações relevantes, contribuindo para uma condução mais segura e informada.
          </p>
          <p style="margin-top: 1rem;">
            O OPSTOP não se limita apenas a operações STOP. A plataforma serve também como 
            ferramenta de <strong>educação rodoviária</strong>, permitindo que entidades oficiais 
            e organizações relevantes partilhem avisos e informações importantes com os motobilistas 
            em determinados distritos.
          </p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>Contas de Autoridade</h2>
          <p>
            Qualquer entidade que pretenda dar avisos aos motobilistas num determinado distrito 
            pode solicitar uma conta específica como <strong>"Autoridade"</strong>. Estas contas 
            permitem que entidades oficiais (como PSP, GNR, câmaras municipais, ou outras 
            organizações relevantes) publiquem avisos e informações de educação rodoviária 
            direcionados aos condutores de uma região específica.
          </p>
          <p style="margin-top: 1rem;">
            Para solicitar uma conta de Autoridade, entre em contacto connosco através dos 
            canais disponíveis na plataforma, indicando a entidade que representa e o distrito 
            ou distritos para os quais pretende publicar avisos.
          </p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>Funcionalidades</h2>
          <ul style="list-style: disc; padding-left: 1.5rem;">
            <li><strong>Feed de Publicações:</strong> Vê e partilha informações sobre o trânsito em tempo real</li>
            <li><strong>Mapa Interativo:</strong> Visualiza ocorrências num mapa geográfico</li>
            <li><strong>Categorias:</strong> Organiza informações por tipo (Operações STOP, Acidentes, Condicionamentos, etc.)</li>
            <li><strong>Notificações:</strong> Recebe alertas sobre situações relevantes na tua zona</li>
            <li><strong>Moderação:</strong> Sistema de moderação comunitária para manter a qualidade do conteúdo</li>
          </ul>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>Responsabilidade</h2>
          <p>
            O OPSTOP é uma plataforma comunitária e não pretende substituir fontes oficiais de informação. 
            As informações partilhadas são fornecidas pelos utilizadores e não garantimos a sua precisão absoluta. 
            Sempre verifica informações críticas através de fontes oficiais antes de tomar decisões importantes.
          </p>
          <p style="margin-top: 1rem;">
            <strong>Importante:</strong> O OPSTOP não pretende ser ilegal. Respeitamos todas as leis e regulamentos 
            aplicáveis e encorajamos os utilizadores a fazerem o mesmo.
          </p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>Comunidade</h2>
          <p>
            O OPSTOP é construído pela comunidade, para a comunidade. A tua participação é essencial 
            para o sucesso da plataforma. Partilha informações úteis, respeita outros utilizadores e 
            ajuda a manter a qualidade do conteúdo.
          </p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>Contacto</h2>
          <p>
            Se tiveres questões, sugestões ou precisares de ajuda, podes contactar-nos através dos 
            canais disponíveis na plataforma ou através do email de suporte.
          </p>
        </section>

        <div style="margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--border); text-align: center;">
          <p style="color: var(--text-secondary);">
            OPSTOP - Comunidade de Condutores Portugueses
          </p>
          <p style="color: var(--text-tertiary); font-size: 0.875rem; margin-top: 0.5rem;">
            © ${new Date().getFullYear()} OPSTOP. Todos os direitos reservados.
          </p>
        </div>
      </div>
    `;
  }
}

