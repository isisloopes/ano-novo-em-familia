export interface DuvidoChallenge {
  id: string;
  category: 'Mente Rápida' | 'Criatividade' | 'Festa & Ação';
  prompt: string;
  unit: string;       // ex: "itens", "palavras", "nomes", "vezes"
  seconds: number;    // tempo padrão da rodada
  minBid: number;     // lance mínimo sugerido
}

export const DUVIDO_CHALLENGES: DuvidoChallenge[] = [
  // Mente Rápida
  { id: 'd1', category: 'Mente Rápida', prompt: 'Quantas frutas você consegue citar?', unit: 'frutas', seconds: 15, minBid: 4 },
  { id: 'd2', category: 'Mente Rápida', prompt: 'Quantos sabores de pizza você cita?', unit: 'sabores', seconds: 15, minBid: 4 },
  { id: 'd3', category: 'Mente Rápida', prompt: 'Quantas capitais do Brasil você lembra?', unit: 'capitais', seconds: 15, minBid: 4 },
  { id: 'd4', category: 'Mente Rápida', prompt: 'Quantos animais com a letra C você cita?', unit: 'animais', seconds: 15, minBid: 3 },
  { id: 'd5', category: 'Mente Rápida', prompt: 'Quantos países da Europa você cita?', unit: 'países', seconds: 15, minBid: 4 },
  { id: 'd6', category: 'Mente Rápida', prompt: 'Quantas marcas de carro você cita?', unit: 'marcas', seconds: 15, minBid: 4 },
  { id: 'd7', category: 'Mente Rápida', prompt: 'Quantos filmes da Disney você lembra?', unit: 'filmes', seconds: 15, minBid: 4 },
  { id: 'd8', category: 'Mente Rápida', prompt: 'Quantas novelas brasileiras você cita?', unit: 'novelas', seconds: 15, minBid: 3 },
  { id: 'd9', category: 'Mente Rápida', prompt: 'Quantos sabores de sorvete você cita?', unit: 'sabores', seconds: 15, minBid: 4 },
  { id: 'd10', category: 'Mente Rápida', prompt: 'Quantas comidas típicas de festa de família você cita?', unit: 'comidas', seconds: 15, minBid: 4 },
  { id: 'd11', category: 'Mente Rápida', prompt: 'Quantos esportes com bola você lembra?', unit: 'esportes', seconds: 15, minBid: 4 },
  { id: 'd12', category: 'Mente Rápida', prompt: 'Quantos super-heróis você consegue citar?', unit: 'heróis', seconds: 15, minBid: 4 },
  { id: 'd13', category: 'Mente Rápida', prompt: 'Quantas cores diferentes você cita?', unit: 'cores', seconds: 10, minBid: 5 },
  { id: 'd14', category: 'Mente Rápida', prompt: 'Quantos animais marinhos você lembra?', unit: 'animais', seconds: 15, minBid: 4 },
  { id: 'd15', category: 'Mente Rápida', prompt: 'Quantas profissões você consegue citar?', unit: 'profissões', seconds: 15, minBid: 5 },
  { id: 'd16', category: 'Mente Rápida', prompt: 'Quantos doces brasileiros você lembra?', unit: 'doces', seconds: 15, minBid: 4 },
  { id: 'd17', category: 'Mente Rápida', prompt: 'Quantas raças de cachorro você cita?', unit: 'raças', seconds: 15, minBid: 4 },
  { id: 'd18', category: 'Mente Rápida', prompt: 'Quantos instrumentos musicais você cita?', unit: 'instrumentos', seconds: 15, minBid: 4 },
  { id: 'd19', category: 'Mente Rápida', prompt: 'Quantos desenhos animados clássicos você lembra?', unit: 'desenhos', seconds: 15, minBid: 4 },
  { id: 'd20', category: 'Mente Rápida', prompt: 'Quantos times de futebol do Brasil você cita?', unit: 'times', seconds: 15, minBid: 5 },
  { id: 'd21', category: 'Mente Rápida', prompt: 'Quantas cidades do Brasil (sem repetir) você cita?', unit: 'cidades', seconds: 15, minBid: 5 },
  { id: 'd22', category: 'Mente Rápida', prompt: 'Quantas flores ou plantas você consegue citar?', unit: 'plantas', seconds: 15, minBid: 4 },
  { id: 'd23', category: 'Mente Rápida', prompt: 'Quantos meios de transporte você cita?', unit: 'meios', seconds: 15, minBid: 4 },
  { id: 'd24', category: 'Mente Rápida', prompt: 'Quantos temperos de cozinha você lembra?', unit: 'temperos', seconds: 15, minBid: 4 },
  { id: 'd25', category: 'Mente Rápida', prompt: 'Quantos cantores ou bandas brasileiras você cita?', unit: 'artistas', seconds: 15, minBid: 5 },
  { id: 'd26', category: 'Mente Rápida', prompt: 'Quantas bebidas (com ou sem álcool) você cita?', unit: 'bebidas', seconds: 15, minBid: 5 },
  { id: 'd27', category: 'Mente Rápida', prompt: 'Quantos personagens da Turma da Mônica ou Chaves você cita?', unit: 'personagens', seconds: 15, minBid: 4 },
  { id: 'd28', category: 'Mente Rápida', prompt: 'Quantos países que falam espanhol você lembra?', unit: 'países', seconds: 15, minBid: 3 },
  { id: 'd29', category: 'Mente Rápida', prompt: 'Quantas partes do corpo humano você cita?', unit: 'partes', seconds: 10, minBid: 6 },
  { id: 'd30', category: 'Mente Rápida', prompt: 'Quantos tipos de queijo ou pão você cita?', unit: 'tipos', seconds: 15, minBid: 4 },

  // Criatividade
  { id: 'd31', category: 'Criatividade', prompt: 'Quantas coisas que existem dentro de uma cozinha você cita?', unit: 'itens', seconds: 15, minBid: 6 },
  { id: 'd32', category: 'Criatividade', prompt: 'Quantas coisas que você leva pra praia você cita?', unit: 'itens', seconds: 15, minBid: 5 },
  { id: 'd33', category: 'Criatividade', prompt: 'Quantas palavras que começam com a letra P você cita?', unit: 'palavras', seconds: 15, minBid: 5 },
  { id: 'd34', category: 'Criatividade', prompt: 'Quantas palavras que começam com a letra M você cita?', unit: 'palavras', seconds: 15, minBid: 5 },
  { id: 'd35', category: 'Criatividade', prompt: 'Quantas palavras que rimam com "AMOR" você cita?', unit: 'rimas', seconds: 15, minBid: 4 },
  { id: 'd36', category: 'Criatividade', prompt: 'Quantas palavras que rimam com "ÃO" (ex: pão, mão) você cita?', unit: 'rimas', seconds: 15, minBid: 6 },
  { id: 'd37', category: 'Criatividade', prompt: 'Quantas desculpas para chegar atrasado você inventa?', unit: 'desculpas', seconds: 20, minBid: 3 },
  { id: 'd38', category: 'Criatividade', prompt: 'Quantas coisas que sempre somem em casa você cita?', unit: 'coisas', seconds: 15, minBid: 4 },
  { id: 'd39', category: 'Criatividade', prompt: 'Quantas coisas amarelas você consegue citar?', unit: 'coisas', seconds: 15, minBid: 4 },
  { id: 'd40', category: 'Criatividade', prompt: 'Quantas coisas redondas você consegue citar?', unit: 'coisas', seconds: 15, minBid: 5 },
  { id: 'd41', category: 'Criatividade', prompt: 'Quantos aplicativos de celular você cita?', unit: 'apps', seconds: 15, minBid: 5 },
  { id: 'd42', category: 'Criatividade', prompt: 'Quantas palavras em inglês usadas no Brasil você cita?', unit: 'palavras', seconds: 15, minBid: 5 },
  { id: 'd43', category: 'Criatividade', prompt: 'Quantas coisas que funcionam na tomada ou bateria você cita?', unit: 'itens', seconds: 15, minBid: 5 },
  { id: 'd44', category: 'Criatividade', prompt: 'Quantas coisas que dão medo você cita?', unit: 'coisas', seconds: 15, minBid: 4 },
  { id: 'd45', category: 'Criatividade', prompt: 'Quantas peças de roupa ou calçado você cita?', unit: 'peças', seconds: 15, minBid: 6 },
  { id: 'd46', category: 'Criatividade', prompt: 'Quantas coisas que ficam dentro da geladeira você cita?', unit: 'itens', seconds: 15, minBid: 5 },
  { id: 'd47', category: 'Criatividade', prompt: 'Quantos nomes de pessoas que começam com A você cita?', unit: 'nomes', seconds: 15, minBid: 5 },
  { id: 'd48', category: 'Criatividade', prompt: 'Quantas promessas clássicas de Ano Novo você cita?', unit: 'promessas', seconds: 15, minBid: 4 },

  // Festa & Ação
  { id: 'd49', category: 'Festa & Ação', prompt: 'Quantas vezes seguidas você fala "Três pratos de trigo para três tigres tristes" sem errar?', unit: 'vezes', seconds: 15, minBid: 2 },
  { id: 'd50', category: 'Festa & Ação', prompt: 'Quantos elogios diferentes para pessoas da roda você faz?', unit: 'elogios', seconds: 15, minBid: 4 },
  { id: 'd51', category: 'Festa & Ação', prompt: 'Quantas coisas que você compraria se ganhasse na Mega da Virada?', unit: 'coisas', seconds: 15, minBid: 5 },
  { id: 'd52', category: 'Festa & Ação', prompt: 'Quantos motivos para comemorar o Ano Novo você cita?', unit: 'motivos', seconds: 15, minBid: 4 },
  { id: 'd53', category: 'Festa & Ação', prompt: 'Quantos polichinelos você faz antes do tempo acabar?', unit: 'polichinelos', seconds: 15, minBid: 8 },
  { id: 'd54', category: 'Festa & Ação', prompt: 'Quantos nomes de pessoas presentes nesta sala/festa você fala?', unit: 'nomes', seconds: 10, minBid: 5 },
  { id: 'd55', category: 'Festa & Ação', prompt: 'Quantas músicas famosas (só o nome ou refrão) você lembra?', unit: 'músicas', seconds: 15, minBid: 4 },
  { id: 'd56', category: 'Festa & Ação', prompt: 'Quantos presentes clássicos de Amigo Secreto você cita?', unit: 'presentes', seconds: 15, minBid: 4 },
  { id: 'd57', category: 'Festa & Ação', prompt: 'Quantas coisas que têm na mesa da ceia você cita?', unit: 'itens', seconds: 15, minBid: 5 },
  { id: 'd58', category: 'Festa & Ação', prompt: 'Quantas superstições ou tradições de Ano Novo você lembra?', unit: 'tradições', seconds: 20, minBid: 3 },
];
