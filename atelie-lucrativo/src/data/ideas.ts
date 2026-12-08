// Base estruturada para o gerador de ideias. São sugestões criativas,
// não receitas técnicas verificadas. Personagens são genéricos (sem marcas).
export type ThemeData = { characters: string[]; elements: string[]; collections: string[]; colors: string[] };

export const THEMES: Record<string, ThemeData> = {
  "Safári": { characters: ["leãozinho de juba fofa", "girafa de pescoço curtinho", "elefante com orelhas grandes", "zebra listrada", "macaquinho pendurado"], elements: ["folhas de palmeira", "sol estilizado", "nuvens", "montanhas suaves", "pegadas"], collections: ["Pequena Savana", "Expedição Fofa", "Amigos da Selva"], colors: ["safari-savana-dourada", "safari-safari-bebe"] },
  "Ursinhos": { characters: ["ursinho de gravata", "ursinha com laço", "urso dorminhoco", "ursinho com balão", "urso com cachecol"], elements: ["coração bordado", "nuvem", "estrela", "potinho de mel", "lua crescente"], collections: ["Abraço de Urso", "Ursinhos do Bosque", "Doce Soneca"], colors: ["tons-neutros-cafe-com-leite", "maternidade-berco-de-algodao"] },
  "Fazendinha": { characters: ["vaquinha malhada", "porquinho rosado", "ovelhinha de lã", "galinha com pintinhos", "cavalinho"], elements: ["celeiro", "cerca de madeira", "girassol", "trator", "milho"], collections: ["Bom Dia, Fazenda", "Turma do Celeiro", "Vida no Campo"], colors: ["infantil-fazendinha"] },
  "Fundo do mar": { characters: ["baleia sorridente", "polvo de tentáculos enrolados", "peixinho listrado", "tartaruga", "estrela-do-mar"], elements: ["bolhas", "algas", "conchas", "ondas", "âncora"], collections: ["Mergulho Encantado", "Turma do Oceano", "Maré Mansa"], colors: ["infantil-fundo-do-mar"] },
  "Floresta encantada": { characters: ["raposa", "coruja", "cervo", "esquilo", "ourico"], elements: ["cogumelos", "pinheiros", "folhas de outono", "lanterna", "toquinhos de madeira"], collections: ["Bosque Mágico", "Amigos da Floresta", "Clareira"], colors: ["tons-terrosos-mata", "boho-folha-seca"] },
  "Jardim": { characters: ["joaninha", "abelhinha", "caracol", "minhoca simpática", "passarinho"], elements: ["flores pequenas", "regador", "folhinhas", "cerca branca", "vaso"], collections: ["Jardim Secreto", "Primavera no Quintal", "Florescer"], colors: ["floral-margaridas", "floral-jardim-de-inverno"] },
  "Borboletas": { characters: ["borboleta de asas grandes", "lagartinha", "borboletas em revoada"], elements: ["flores", "ramos", "pontos de luz", "folhas", "arco"], collections: ["Voo Leve", "Metamorfose", "Asas de Seda"], colors: ["tons-pasteis-macarons", "floral-campo-de-lavanda"] },
  "Princesas genéricas": { characters: ["princesinha de coroa simples", "fada com varinha", "dama com capa", "unicórnio", "castelinho"], elements: ["coroa", "estrelas", "laços", "corações", "tiara"], collections: ["Reino Encantado", "Pequena Majestade", "Contos de Algodão"], colors: ["tons-pasteis-algodao-doce", "pascoa-pascoa-lilas"] },
  "Céu e estrelas": { characters: ["lua sonolenta", "estrela sorridente", "nuvem fofinha", "astronauta", "foguete"], elements: ["estrelas", "lua", "nuvens", "planetas", "cometas"], collections: ["Boa Noite", "Céu de Algodão", "Sonho Estrelado"], colors: ["infantil-ceu-estrelado", "tons-pasteis-ceu-de-manha"] },
  "Arco-íris": { characters: ["arco-íris com nuvens", "gotinha de chuva", "sol risonho", "nuvem"], elements: ["gotas", "nuvens", "sol", "coração", "estrelas"], collections: ["Depois da Chuva", "Colorindo", "Arco de Luz"], colors: ["infantil-arco-iris-suave"] },
  "Coelhinhos": { characters: ["coelhinho de orelha caída", "coelha com vestido", "coelho com cenoura", "coelhinho dormindo"], elements: ["cenouras", "flores", "laços", "ovos", "grama"], collections: ["Toca do Coelho", "Orelhinhas", "Pulo Doce"], colors: ["infantil-coelhinhos", "pascoa-cenoura-e-coelho"] },
  "Dinossauros": { characters: ["dino pescoçudo", "dino de chifres", "filhote saindo do ovo", "dino com placas nas costas"], elements: ["vulcão", "folhas grandes", "ovos", "pegadas", "palmeiras"], collections: ["Pequenos Gigantes", "Era dos Dinos", "Dinoaventura"], colors: ["infantil-dinossauros", "tons-terrosos-mata"] },
  "Batizado": { characters: ["anjinho", "pomba da paz", "cordeirinho"], elements: ["cruz delicada", "ramos de oliveira", "nuvens", "terço", "estrela"], collections: ["Bênção", "Luz e Paz", "Primeiro Sacramento"], colors: ["tons-neutros-perola", "maternidade-manha-de-domingo"] },
  "Natal": { characters: ["papai noel", "rena", "boneco de neve", "anjo", "biscoito de gengibre"], elements: ["pinheiro", "estrela", "guirlanda", "bengala doce", "flocos de neve"], collections: ["Natal em Família", "Noite Feliz", "Ateliê do Noel"], colors: ["natal-natal-classico", "natal-natal-nordico"] },
  "Páscoa": { characters: ["coelho", "pintinho", "ovelhinha"], elements: ["ovos decorados", "cenouras", "cestinha", "flores", "laços"], collections: ["Doce Páscoa", "Cestinha Mágica", "Renascer"], colors: ["pascoa-ovos-pintados", "pascoa-chocolate-ao-leite"] },
  "Dia das Mães": { characters: ["mamãe e filhote", "flor com coração", "passarinhos no ninho"], elements: ["corações", "flores", "ninho", "laço", "iniciais"], collections: ["Colo de Mãe", "Para Sempre", "Amor que Abraça"], colors: ["floral-buque-de-peonias", "maternidade-colo-de-mae"] },
};

export const PRODUCT_TYPES = ["Porta-maternidade", "Amigurumi", "Boneca de pano", "Móbile", "Naninha", "Quadro bordado", "Almofada", "Kit higiene", "Lembrancinha", "Guirlanda", "Tapete", "Chaveiro", "Mantinha", "Bolsa", "Enfeite de porta"];
export const AUDIENCES = ["Bebês", "Crianças", "Gestantes", "Mães", "Presentes corporativos", "Decoração de casa", "Festas e eventos"];
export const STYLES = ["Delicado", "Minimalista", "Boho", "Clássico", "Divertido", "Rústico", "Moderno"];
export const OCCASIONS = ["Chá de bebê", "Maternidade", "Aniversário", "Batizado", "Natal", "Páscoa", "Dia das Mães", "Decoração do dia a dia"];
export const DIFFICULTY = ["Iniciante", "Intermediário", "Avançado"];

const PERSONALIZATION = ["nome bordado ou aplicado", "inicial em feltro", "data de nascimento", "cores escolhidas pela cliente", "tag com frase curta", "acessório removível (laço, chapéu)", "versão em tamanho menor para lembrancinha"];
const COMPLEMENTS: Record<string, string[]> = {
  default: ["chaveiro do mesmo personagem", "tag de agradecimento", "embalagem com laço", "cartão com cuidados de lavagem"],
  "Porta-maternidade": ["lembrancinhas no mesmo tema", "naninha combinando", "enfeite para o berço", "quadro com o nome"],
  "Amigurumi": ["chocalho do personagem", "mini versão para chaveiro", "móbile com a turma"],
  "Boneca de pano": ["roupinha extra", "naninha da boneca", "caminha ou cestinho"],
  "Móbile": ["quadro decorativo", "naninha", "prendedor de chupeta"],
};
const COMPOSITION = ["personagem principal no centro com elementos menores ao redor", "três tamanhos diferentes do mesmo elemento criando ritmo", "base neutra e uma única cor de destaque", "elementos em degradê do claro para o escuro", "composição em arco, como um arco-íris", "simetria: mesmo elemento dos dois lados"];
const DIFFICULTY_TIP: Record<string, string> = {
  Iniciante: "Prefira formas simples (bolinhas, corações, nuvens) e poucas cores.",
  "Intermediário": "Combine um personagem com dois ou três elementos de apoio.",
  "Avançado": "Explore detalhes como bordados, texturas e peças articuladas.",
};

export type IdeaInput = { artesanato: string; produto: string; tema: string; publico: string; estilo: string; cores: string; ocasiao: string; dificuldade: string };
export type Idea = { title: string; characters: string[]; paletteKeys: string[]; elements: string[]; collectionName: string; personalization: string[]; complements: string[]; composition: string; kit: string; tip: string };

function rotate<T>(arr: T[], n: number, k: number): T[] {
  const out: T[] = [];
  for (let i = 0; i < Math.min(k, arr.length); i++) out.push(arr[(n + i) % arr.length]);
  return out;
}

export function generateIdeas(inp: IdeaInput, seed = 0): Idea[] {
  const theme = THEMES[inp.tema] ?? THEMES["Ursinhos"];
  const list: Idea[] = [];
  for (let k = 0; k < 3; k++) {
    const s = seed * 3 + k;
    const chars = rotate(theme.characters, s, inp.dificuldade === "Iniciante" ? 1 : 2);
    const collection = theme.collections[s % theme.collections.length];
    const comps = COMPLEMENTS[inp.produto] ?? COMPLEMENTS.default;
    const product = inp.produto || "Peça";
    list.push({
      title: `${product} ${inp.tema ? `${inp.tema.toLowerCase()} ` : ""}com ${chars[0]}`,
      characters: chars,
      paletteKeys: theme.colors,
      elements: rotate(theme.elements, s + 1, 3),
      collectionName: `${collection}${inp.estilo ? ` — linha ${inp.estilo.toLowerCase()}` : ""}`,
      personalization: rotate(PERSONALIZATION, s, 3),
      complements: rotate(comps, s, 2),
      composition: COMPOSITION[s % COMPOSITION.length],
      kit: `Kit ${collection}: ${product.toLowerCase()} + ${comps[s % comps.length]}${inp.ocasiao ? `, pensado para ${inp.ocasiao.toLowerCase()}` : ""}${inp.publico ? ` (${inp.publico.toLowerCase()})` : ""}.`,
      tip: `${DIFFICULTY_TIP[inp.dificuldade] ?? DIFFICULTY_TIP["Intermediário"]}${inp.cores ? ` Cores pedidas: ${inp.cores}.` : ""}`,
    });
  }
  return list;
}
