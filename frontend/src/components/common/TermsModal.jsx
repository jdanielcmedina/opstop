import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function TermsModal({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle className="text-2xl">Termos e Condições</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">1. Aceitação dos Termos</h2>
            <p>Ao aceder e utilizar o OPSTOP, aceitas estar vinculado a estes Termos e Condições. Se não concordares com alguma parte destes termos, não deves utilizar o serviço.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">2. Descrição do Serviço</h2>
            <p>O OPSTOP é uma plataforma comunitária que permite aos utilizadores partilhar informações sobre operações STOP, acidentes, condicionamentos de trânsito e outras situações relevantes para condutores.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">3. Utilização do Serviço</h2>
            <p className="mb-2">Concordas em:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Fornecer informações precisas e atualizadas</li>
              <li>Não publicar conteúdo ofensivo, difamatório ou ilegal</li>
              <li>Respeitar os direitos de outros utilizadores</li>
              <li>Não utilizar o serviço para atividades ilegais</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">4. Responsabilidade</h2>
            <p>O OPSTOP não garante a precisão, completude ou utilidade das informações partilhadas. As informações são fornecidas "como estão" e não assumimos responsabilidade por decisões tomadas com base nestas informações.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">5. Moderação</h2>
            <p>Reservamo-nos o direito de moderar, editar ou remover qualquer conteúdo que viole estes termos ou que consideremos inadequado.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">6. Propriedade Intelectual</h2>
            <p>Todo o conteúdo publicado pelos utilizadores permanece propriedade dos mesmos. Ao publicar, concedes ao OPSTOP uma licença não exclusiva para exibir e distribuir o conteúdo na plataforma.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">7. Alterações aos Termos</h2>
            <p>Reservamo-nos o direito de modificar estes termos a qualquer momento. As alterações entrarão em vigor imediatamente após a publicação.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-2">8. Contacto</h2>
            <p>Para questões sobre estes termos, contacta-nos através dos canais disponíveis na plataforma.</p>
          </section>

          <div className="pt-4 border-t border-border">
            <p className="text-xs">
              Última atualização: {new Date().toLocaleDateString('pt-PT')}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
