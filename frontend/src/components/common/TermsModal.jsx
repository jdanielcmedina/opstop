import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const UPDATED = '5 de dezembro de 2026';

export default function TermsModal({ open, onOpenChange }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[92dvh] overflow-y-auto p-5 sm:p-6 bg-background">
        <DialogHeader>
          <DialogTitle className="text-xl sm:text-2xl">Termos e Condições de Utilização</DialogTitle>
        </DialogHeader>

        <div className="space-y-5 text-sm text-muted-foreground leading-relaxed pr-1">
          <p className="text-xs">
            Operador: OPSTOP (doravante «Serviço», «nós»). Aplicação disponível em opstop.org e apps associadas.
            Lei aplicável: República Portuguesa e Regulamento (UE) 2016/679 (RGPD). Última atualização: {UPDATED}.
          </p>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">1. Aceitação e capacidade</h2>
            <p>
              Ao criar conta, confirmar o link de email, aceder ou utilizar o Serviço, declara que leu, compreendeu
              e aceita integralmente estes Termos, a Política de Privacidade/Cookies e as regras da comunidade.
              Se não concordar, deve abster-se de utilizar o Serviço. A utilização por menores de 16 anos exige
              consentimento do titular da responsabilidade parental, nos termos do art. 8.º do RGPD e legislação portuguesa.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">2. Objeto do Serviço</h2>
            <p className="mb-2">
              A OPSTOP é uma plataforma comunitária de informação em tempo quase real sobre operações STOP,
              acidentes, condicionamentos, obras e outras situações relevantes para a circulação rodoviária.
              O Serviço inclui feed, mapa, mensagens entre utilizadores, perfil e, quando contratados, planos Premium.
            </p>
            <p>
              O conteúdo é gerado sobretudo por utilizadores («UGC»). A OPSTOP não é autoridade de trânsito,
              força de segurança, serviço de emergência nem substituto de canais oficiais (113/112, INEM, GNR, PSP, IMT, IP, concessionárias).
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">3. Conta, magic link e segurança</h2>
            <ul className="list-disc list-inside space-y-1.5 ml-1">
              <li>O acesso é feito exclusivamente por magic link enviado para o email indicado. Não utilizamos passwords nem associação a contas Google.</li>
              <li>No registo, a conta só fica ativa após confirmação do link no email. O link é pessoal, temporário (tipicamente 15 minutos) e de utilização única para estabelecer sessão.</li>
              <li>É responsável pela confidencialidade do email e do dispositivo. Não reencaminhe links de acesso a terceiros.</li>
              <li>Pode eliminar a conta nas definições. Alguns registos legais ou de segurança podem ser retidos nos prazos legalmente exigidos.</li>
              <li>Reservamo-nos o direito de suspender ou eliminar contas por violação destes Termos, fraude, abuso ou risco para outros utilizadores.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">4. Conduta e conteúdo proibido</h2>
            <p className="mb-2">O utilizador compromete-se a:</p>
            <ul className="list-disc list-inside space-y-1.5 ml-1">
              <li>Publicar apenas informação que acredite ser verdadeira, atual e útil, sem alarmismo injustificado;</li>
              <li>Não publicar dados pessoais de terceiros (matrículas com identificação de pessoas, contactos, imagens de rostos identificáveis sem base legal);</li>
              <li>Não insultar, ameaçar, discriminar, difamar, assediar ou incitar à violência ou ao ódio;</li>
              <li>Não utilizar o Serviço para obstruir autoridades, facilitar infrações ou atividades ilícitas;</li>
              <li>Não fazer scraping abusivo, engenharia reversa indevida, spam, bots sem autorização, ou sobrecarregar a infraestrutura;</li>
              <li>Não carregar malware, conteúdo sexual ilegal, CSAM, ou material que viole direitos de propriedade intelectual.</li>
            </ul>
            <p className="mt-2">
              A OPSTOP pode moderar, editar, ocultar ou remover conteúdo e aplicar sanções (aviso, restrição, banimento)
              sem prejuízo de denúncia às autoridades competentes.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">5. Natureza informativa e exclusão de responsabilidade</h2>
            <p className="mb-2">
              TODA A INFORMAÇÃO É FORNECIDA «TAL COMO ESTÁ» E «CONFORME DISPONÍVEL», SEM GARANTIAS EXPRESSAS OU IMPLÍCITAS
              DE EXATIDÃO, ATUALIDADE, INTEGRIDADE OU ADEQUAÇÃO A UM FIM PARTICULAR.
            </p>
            <ul className="list-disc list-inside space-y-1.5 ml-1">
              <li>Não garanta a existência, localização ou estado de qualquer operação STOP, acidente ou condicionamento;</li>
              <li>Não se baseie exclusivamente na OPSTOP para decisões de condução, rotas ou segurança; mantenha atenção permanente à estrada e cumpra o Código da Estrada;</li>
              <li>Na medida máxima permitida pela lei portuguesa e da UE, a OPSTOP e os seus operadores não respondem por danos diretos, indiretos, lucros cessantes, perda de dados, acidentes, coimas ou prejuízos decorrentes do uso ou impossibilidade de uso do Serviço, salvo dolo ou culpa grave demonstrados;</li>
              <li>Os utilizadores são responsáveis pelo conteúdo que publicam e pelas consequências legais desse conteúdo.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">6. Propriedade intelectual e licença de UGC</h2>
            <p>
              Marcas, logótipos, software, design e bases de dados da OPSTOP são protegidos. É concedida uma licença
              limitada, revogável e não exclusiva para usar o Serviço para fins pessoais e não comerciais, salvo acordo Premium em contrário.
              Ao publicar conteúdo, mantém a titularidade mas concede à OPSTOP uma licença mundial, gratuita, não exclusiva,
              sublicenciável e transferível para alojar, reproduzir, adaptar (formato), comunicar ao público e promover o conteúdo
              no âmbito do Serviço, enquanto a publicação permanecer ativa e pelo tempo necessário a cópias de segurança e obrigações legais.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">7. Planos Premium e pagamentos</h2>
            <p>
              Durante a fase BETA, planos Premium/Plus podem não estar disponíveis para contratação.
              Funcionalidades Premium (ex.: filtros avançados no mapa, estatísticas, ausência de anúncios, limites alargados de mensagens/publicações,
              distintivo de perfil) podem ser oferecidas mediante subscrição quando forem lançadas. Preços, duração, renovação e cancelamento constam da página de planos
              no momento da contratação. Salvo disposição legal imperativa de direito de resolução (se aplicável a consumidores em contratos à distância),
              conteúdos digitais fornecidos com consentimento expresso para início imediato podem limitar o direito de arrependimento nos termos do DL n.º 24/2014.
              Falhas de pagamento podem resultar em rebaixamento para o plano gratuito.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">8. Dados pessoais (RGPD)</h2>
            <p className="mb-2">
              Tratamos dados pessoais para prestar o Serviço: email, identificadores de conta, perfil, conteúdos publicados,
              metadados técnicos (IP, dispositivo, logs de segurança), localização aproximada quando o utilizador a partilha,
              e preferências de cookies. Bases legais típicas: execução de contrato (art. 6.º/1/b RGPD), interesse legítimo
              em segurança e melhoria (art. 6.º/1/f), e consentimento para cookies não essenciais e comunicações de marketing (art. 6.º/1/a).
            </p>
            <p className="mb-2">
              Direitos: acesso, retificação, apagamento, limitação, oposição, portabilidade e reclamação à CNPD (www.cnpd.pt).
              Para exercer direitos: contacte através dos canais indicados no Serviço. Conservamos dados pelo tempo da conta
              e prazos legais de defesa de direitos e obrigações fiscais/contabilísticas, quando aplicável.
            </p>
            <p>
              Podem ser utilizados subprocessadores (alojamento, email transacional, CDN, analytics com consentimento).
              Transferências para fora do EEE, se existirem, far-se-ão com salvaguardas adequadas (cláusulas-tipo da Comissão Europeia ou equivalente).
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">9. Cookies e tecnologias semelhantes</h2>
            <p>
              Utilizamos cookies essenciais à autenticação e segurança. Cookies de preferências, estatística e marketing
              só são usados com consentimento através do banner, podendo ser recusados. Pode alterar a escolha apagando
              o armazenamento local do browser ou contactando-nos. Detalhes adicionais constam do aviso de cookies na aplicação.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">10. Disponibilidade, alterações e rescisão</h2>
            <p>
              Podemos modificar, suspender ou descontinuar funcionalidades com aviso razoável quando possível.
              Podemos atualizar estes Termos; a data de atualização será indicada. O uso continuado após aviso razoável
              constitui aceitação, salvo quando a lei exigir novo consentimento. Qualquer das partes pode cessar a relação
              eliminando a conta ou, por nossa parte, encerrando o acesso por justo motivo.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">11. Lei aplicável e foro</h2>
            <p>
              Estes Termos regem-se pela lei portuguesa. Sem prejuízo de direitos imperativos de consumidores
              (incluindo foro do domicílio do consumidor na UE), as partes submetem-se aos tribunais competentes de Portugal.
              Se alguma cláusula for inválida, as restantes mantêm-se. A versão em português prevalece em caso de conflito com traduções.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-foreground mb-2">12. Contacto</h2>
            <p>
              Para questões sobre estes Termos, privacidade ou exercício de direitos RGPD, utilize os canais de contacto
              disponíveis em opstop.org / suporte na aplicação, indicando o email da conta.
            </p>
          </section>

          <div className="pt-3 border-t border-border text-xs">
            Última atualização: {UPDATED}. Ao confirmar o registo ou utilizar o Serviço, aceita estes Termos.
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
