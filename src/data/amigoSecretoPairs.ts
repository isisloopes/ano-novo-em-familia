export interface AmigoSecretoPair {
  id: string;
  identity: string; // Frase principal: "Eu sou..."
  match: string;    // Frase complementar de quem tirou esta pessoa
  priority?: boolean; // Prioridade no sorteio ⭐
}

export const DEFAULT_AMIGO_SECRETO_PAIRS: AmigoSecretoPair[] = [
  { id: 'p1', identity: 'Eu sou a boca sem dentes', match: 'Eu sou a dentadura dessa boca' },
  { id: 'p2', identity: 'Eu sou a goiaba sem bicho', match: 'Eu sou o bicho dessa goiaba' },
  { id: 'p3', identity: 'Eu sou a testa sem rugas', match: 'Eu sou as rugas dessa testa' },
  { id: 'p4', identity: 'Eu sou a língua sem saliva', match: 'Eu sou a saliva dessa língua' },
  { id: 'p5', identity: 'Eu sou a cueca sem elástico', match: 'Eu sou o elástico dessa cueca' },
  { id: 'p6', identity: 'Eu sou um sapato sem chulé', match: 'Eu sou o chulé desse sapato' },
  { id: 'p7', identity: 'Eu sou uma mala sem alça', match: 'Eu sou a alça dessa mala' },
  { id: 'p8', identity: 'Eu sou uma empada sem azeitona', match: 'Eu sou a azeitona dessa empada' },
  { id: 'p9', identity: 'Eu sou um joelho ralado', match: 'Eu sou o curativo pra cuidar desse joelho' },
  { id: 'p10', identity: 'Eu sou a carteira vazia', match: 'Eu sou o dinheiro pra rechear essa carteira' },
  { id: 'p11', identity: 'Eu sou o celular com 1% de bateria', match: 'Eu sou o carregador que salva esse celular' },
  { id: 'p12', identity: 'Eu sou o Wi-Fi que caiu', match: 'Eu sou a senha que ninguém lembra' },
  { id: 'p13', identity: 'Eu sou o despertador tocando', match: 'Eu sou o botão de soneca desse despertador' },
  { id: 'p14', identity: 'Eu sou o computador travando', match: "Eu sou quem diz 'já tentou reiniciar?'" },
  { id: 'p15', identity: 'Eu sou a dieta começando amanhã', match: 'Eu sou a pizza chegando hoje' },
  { id: 'p16', identity: 'Eu sou a fofoca pela metade', match: 'Eu sou quem sabe o resto da história' },
  { id: 'p17', identity: 'Eu sou a reunião que poderia ser um e-mail', match: 'Eu sou o e-mail que ninguém respondeu' },
  { id: 'p18', identity: 'Eu sou a segunda-feira chegando', match: 'Eu sou a vontade de continuar dormindo' },
  { id: 'p19', identity: 'Eu sou um pé de meia', match: 'Eu sou o outro que sumiu na máquina' },
  { id: 'p20', identity: 'Eu sou a panela sem tampa', match: 'Eu sou a tampa dessa panela' },
  { id: 'p21', identity: 'Eu sou a bolacha sem recheio', match: 'Eu sou o recheio dessa bolacha' },
  { id: 'p22', identity: 'Eu sou o controle remoto sem pilha', match: 'Eu sou a pilha desse controle' },
  { id: 'p23', identity: 'Eu sou a fechadura sem chave', match: 'Eu sou a chave dessa fechadura' },
  { id: 'p24', identity: 'Eu sou a caneca sem alça', match: 'Eu sou a alça dessa caneca' },
  { id: 'p25', identity: 'Eu sou o cabelo despenteado', match: 'Eu sou o pente pra arrumar esse cabelo' },
  { id: 'p26', identity: 'Eu sou a visão embaçada', match: 'Eu sou os óculos pra clarear essa visão' },
  { id: 'p27', identity: 'Eu sou o pé com frio', match: 'Eu sou a meia pra aquecer esse pé' },
  { id: 'p28', identity: 'Eu sou a caneta sem tinta', match: 'Eu sou a tinta dessa caneta' },
  { id: 'p29', identity: 'Eu sou o batom sem tampa', match: 'Eu sou a tampa desse batom' },
  { id: 'p30', identity: 'Eu sou o violão sem cordas', match: 'Eu sou as cordas desse violão' },
  { id: 'p31', identity: 'Eu sou a salada sem tempero', match: 'Eu sou o tempero dessa salada' },
  { id: 'p32', identity: 'Eu sou o bule vazio', match: 'Eu sou o café desse bule' },
  { id: 'p33', identity: 'Eu sou a escova de dente', match: 'Eu sou a pasta dessa escova' },
];
