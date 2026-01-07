export class TermsPage {
  static render() {
    return `
      <div class="container" style="max-width: 800px; margin: 2rem auto; padding: 2rem;">
        <h1 style="margin-bottom: 2rem;">Termos e Condições</h1>
        
        <section style="margin-bottom: 2rem;">
          <h2>1. Aceitação dos Termos</h2>
          <p>Ao aceder e utilizar o OPSTOP, aceitas estar vinculado a estes Termos e Condições. Se não concordares com alguma parte destes termos, não deves utilizar o serviço.</p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>2. Descrição do Serviço</h2>
          <p>O OPSTOP é uma plataforma comunitária que permite aos utilizadores partilhar informações sobre operações STOP, acidentes, condicionamentos de trânsito e outras situações relevantes para condutores.</p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>3. Utilização do Serviço</h2>
          <p>Concordas em:</p>
          <ul>
            <li>Fornecer informações precisas e atualizadas</li>
            <li>Não publicar conteúdo ofensivo, difamatório ou ilegal</li>
            <li>Respeitar os direitos de outros utilizadores</li>
            <li>Não utilizar o serviço para atividades ilegais</li>
          </ul>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>4. Responsabilidade</h2>
          <p>O OPSTOP não garante a precisão, completude ou utilidade das informações partilhadas. As informações são fornecidas "como estão" e não assumimos responsabilidade por decisões tomadas com base nestas informações.</p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>5. Moderação</h2>
          <p>Reservamo-nos o direito de moderar, editar ou remover qualquer conteúdo que viole estes termos ou que consideremos inadequado.</p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>6. Propriedade Intelectual</h2>
          <p>Todo o conteúdo publicado pelos utilizadores permanece propriedade dos mesmos. Ao publicar, concedes ao OPSTOP uma licença não exclusiva para exibir e distribuir o conteúdo na plataforma.</p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>7. Alterações aos Termos</h2>
          <p>Reservamo-nos o direito de modificar estes termos a qualquer momento. As alterações entrarão em vigor imediatamente após a publicação.</p>
        </section>

        <section style="margin-bottom: 2rem;">
          <h2>8. Contacto</h2>
          <p>Para questões sobre estes termos, contacta-nos através dos canais disponíveis na plataforma.</p>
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

