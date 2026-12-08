// Paletas originais para artesanato. Os códigos são cores de tela: servem de
// referência visual e não equivalem a cores comerciais de fios ou tecidos.
export type Palette = { key: string; name: string; category: string; colors: string[]; theme: string; tips: string };

type Row = [string, string, string, string, string];
const P = (category: string, rows: Row[]): Palette[] =>
  rows.map(([name, colors, theme, tips]) => ({ key: `${category}-${name}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-"), name, category, colors: colors.split(" "), theme, tips }));

export const PALETTES: Palette[] = [
  ...P("Maternidade", [
    ["Berço de algodão", "#F4EDE4 #E8D5C4 #C9B29B #A8C3B1 #7E9C8A", "Porta-maternidade neutro", "Use o bege como base e o verde em detalhes como folhas ou laços.", ""],
    ["Primeiro abraço", "#FBE4E6 #F3C6CC #E7A3AE #FFF6EE #C9A27E", "Chá de bebê menina", "Rosa claro no corpo da peça e caramelo no acabamento.", ""],
    ["Manhã de domingo", "#E3EEF5 #C3D9E8 #9BBCD4 #FDF8F0 #D9C5A0", "Quarto azul suave", "Azul médio para o personagem, creme para o fundo.", ""],
    ["Ninho de passarinho", "#EFE6D8 #D8C3A5 #B08F6A #8A9A7B #F7F2EA", "Decoração rústica", "Combina com madeira clara e juta.", ""],
    ["Colo de mãe", "#F7E7E1 #E9C9BE #D1A396 #9E7466 #FCF7F3", "Kit maternidade", "Tons de pele e terracota claro, bom para bonecas de pano.", ""],
  ]),
  ...P("Tons neutros", [
    ["Linho cru", "#F5F0E8 #E4DACB #CFC1AC #A99A86 #6F6355", "Peças atemporais", "Funciona para qualquer gênero e combina com tudo.", ""],
    ["Areia e pedra", "#EDE8E1 #D6CFC4 #B8AFA2 #8E857A #5C554D", "Casa minimalista", "Varie a textura dos pontos já que as cores são próximas.", ""],
    ["Café com leite", "#F3EBE1 #DCC7B0 #BE9F80 #92735A #5E4A3A", "Ursinhos clássicos", "Marrom escuro só nos olhos e focinho.", ""],
    ["Névoa", "#F1F2F0 #DADDD8 #BFC4BD #9AA09A #6C726D", "Decoração moderna", "Cinzas esverdeados elegantes para mantas.", ""],
    ["Pérola", "#FAF8F5 #EDE7DF #DED3C6 #C4B5A3 #A39280", "Batizado e cerimônias", "Branco quebrado com dourado suave nos detalhes.", ""],
  ]),
  ...P("Tons pastéis", [
    ["Algodão-doce", "#FDE2E4 #E2ECE9 #DFE7FD #FFF1E6 #EAD7F1", "Festa infantil", "Alterne as cores em listras ou nas partes do personagem.", ""],
    ["Sorvete de creme", "#FFF4E0 #FFE1C6 #FCD5CE #D8E2DC #ECE4DB", "Lembrancinhas", "Delicada para peças pequenas e chaveiros.", ""],
    ["Céu de manhã", "#E8F1F8 #D4E4F2 #F6E7EF #FBF3E4 #E6E0F3", "Quarto de bebê", "Use o lilás com moderação para dar destaque.", ""],
    ["Jardim de giz", "#E7F0DC #F7E1D7 #EDDCD2 #DEDBD2 #B0C4B1", "Primavera", "Verde e pêssego lembram flores sem exagero.", ""],
    ["Macarons", "#F9D5E5 #EEEEE0 #C5E0DC #E8D3E6 #F6EAC2", "Datas comemorativas", "Uma cor por peça em kits de lembrancinhas.", ""],
  ]),
  ...P("Safári", [
    ["Savana dourada", "#E9D8A6 #CBA35C #94724A #6B8F71 #F4EDE0", "Leão e girafa", "Mostarda para juba, verde para folhagens.", ""],
    ["Safári bebê", "#F2E8D9 #D9C4A3 #A9BFA0 #7E9C82 #C79A6B", "Quarto safári suave", "Versão clara do tema para recém-nascidos.", ""],
    ["Pôr do sol na savana", "#F6D7A7 #E8A87C #C38D5E #7D5A44 #EAE2D6", "Elefante e zebra", "Laranja suave no céu, marrom nos animais.", ""],
    ["Folhas da selva", "#DCE5D0 #A8BF94 #6E8B5E #4A6340 #E8DCC6", "Macaco e tucano", "Varie os verdes nas folhas para dar profundidade.", ""],
    ["Terra de girafa", "#F3E3C3 #E0B97C #B98352 #81603F #FAF5EC", "Girafa", "Manchas no caramelo sobre fundo creme.", ""],
  ]),
  ...P("Floral", [
    ["Buquê de peônias", "#F6D6DA #EBA9B4 #C97384 #8BA888 #FBF4F1", "Flores em crochê", "Rosa forte só no miolo das flores.", ""],
    ["Campo de lavanda", "#EEE8F4 #CDBEE0 #A48CC4 #7C9A79 #F8F6F1", "Sachês e guirlandas", "Lavanda com verde oliva fica clássico.", ""],
    ["Margaridas", "#FFFFFF #FBEFB8 #F2C94C #9DBA8B #5E7D54", "Primavera alegre", "Amarelo no centro, branco nas pétalas.", ""],
    ["Rosa antiga", "#F2DCDB #DDA9A8 #B97880 #75574A #F7EFE9", "Decoração vintage", "Elegante para almofadas e tapetes.", ""],
    ["Jardim de inverno", "#E9EEE6 #BFD1BE #8EAE96 #D9A5B3 #F6EFE8", "Vasos e cachepôs", "Verdes frios com um toque de rosa.", ""],
  ]),
  ...P("Boho", [
    ["Deserto macramê", "#F1E4D3 #D9B99B #C08A64 #8B5E3C #E9D8C4", "Painéis e cestos", "Combine com fios naturais e madeira.", ""],
    ["Terracota boho", "#F4E1D2 #E3A887 #C2714F #8E4A32 #EFE6DA", "Almofadas boho", "Terracota no destaque, creme como base.", ""],
    ["Pôr do sol boho", "#F7DDBF #EDB98A #D9875E #A65D4E #5E5146", "Mantas em listras", "Faça listras largas em degradê.", ""],
    ["Folha seca", "#EDE3D1 #CDB892 #A38B5E #6E7A55 #4B5340", "Quarto boho infantil", "Verde musgo e mostarda queimada.", ""],
    ["Argila e oliva", "#EADCCB #C9A585 #9C7A5B #7F8A62 #F5EFE6", "Decoração natural", "Fica bonito em pontos texturizados.", ""],
  ]),
  ...P("Infantil", [
    ["Arco-íris suave", "#F4B6B6 #F7D4A8 #F5E7A1 #B9D8B4 #A9C7E3", "Móbiles e arco-íris", "Siga a ordem das cores do arco-íris.", ""],
    ["Fundo do mar", "#DFF1F4 #A7D7DE #6BB3C1 #F3B9A6 #FBF3E6", "Baleia e polvo", "Coral para estrelas e conchas.", ""],
    ["Fazendinha", "#F6E8C3 #E8B86D #C86B5A #8DA977 #F9F6EF", "Vaca, porco e galinha", "Vermelho queimado no celeiro, verde no pasto.", ""],
    ["Dinossauros", "#D8E7C9 #9CC08A #5D8C5A #F2C879 #E7F0E1", "Dinos fofos", "Verde base com barriga amarela.", ""],
    ["Céu estrelado", "#2F3A5A #5B6A93 #A3B3D6 #F4D58D #FBF8F0", "Lua e estrelas", "Azul noite com estrelas amarelo suave.", ""],
    ["Coelhinhos", "#FBEFF1 #F2D1D7 #E5E5E5 #C9DDC7 #FFFFFF", "Coelho de pano", "Rosa só no focinho e dentro das orelhas.", ""],
  ]),
  ...P("Natal", [
    ["Natal clássico", "#B33A3A #E8D7C3 #2F5D50 #D4AF37 #FFFFFF", "Enfeites tradicionais", "Dourado apenas em fitas e estrelas.", ""],
    ["Natal nórdico", "#FFFFFF #E6E2DA #B8B2A7 #8C2F39 #4A5D52", "Decoração escandinava", "Muito branco com detalhes vinho.", ""],
    ["Natal doce", "#F5D0D4 #E79AA4 #FFFFFF #A8C5B5 #F2E1C1", "Natal infantil", "Versão rosa e menta do Natal.", ""],
    ["Pinheiro nevado", "#E8F0EC #9DB8A6 #4E7A63 #2D4A3E #F7F3EC", "Árvores de crochê", "Degradê de verdes com pontas brancas.", ""],
    ["Biscoito de gengibre", "#F2E3D0 #C68B59 #8B5A3C #B33A3A #FFFFFF", "Bonecos de gengibre", "Branco para o glacê, vermelho nos botões.", ""],
  ]),
  ...P("Páscoa", [
    ["Ovos pintados", "#F7E1E5 #FCEBC7 #D8EBD8 #DCE6F5 #E9DDF2", "Ovos e cestas", "Um tom por ovo para kits coloridos.", ""],
    ["Cenoura e coelho", "#FFFFFF #F2D1D7 #F2A65A #7FA36B #F7EFE3", "Coelhos com cenoura", "Laranja só na cenoura para destacar.", ""],
    ["Chocolate ao leite", "#F3E7DA #D7B899 #A9774F #6E4A33 #F9D9DF", "Lembrancinhas de chocolate", "Marrons com laço rosa.", ""],
    ["Jardim de Páscoa", "#EAF3E3 #BFDCAE #F8E7A1 #F4C2C2 #FFFFFF", "Decoração de mesa", "Fresco e alegre para enfeites.", ""],
    ["Páscoa lilás", "#F3EEF8 #D8C8EA #B49CD6 #F6E6B4 #FFFFFF", "Coelhos lilás", "Amarelo claro em detalhes.", ""],
  ]),
  ...P("Tons vibrantes", [
    ["Festa junina", "#E94F37 #F6AE2D #F2E8CF #33658A #86BBD8", "Bandeirinhas e enfeites", "Use em bandeirinhas alternando as cores.", ""],
    ["Tropical", "#FF6F61 #FFB347 #FFE66D #2EC4B6 #1B998B", "Verão e frutas", "Bom para chaveiros e acessórios.", ""],
    ["Circo alegre", "#D7263D #F46036 #F9C80E #1B998B #2E294E", "Festa infantil", "Vermelho e amarelo dominantes.", ""],
    ["Frida", "#C1121F #F77F00 #FCBF49 #2A9D8F #264653", "Flores mexicanas", "Flores grandes em cores fortes.", ""],
    ["Pop", "#FF477E #FF85A1 #FFD166 #06D6A0 #118AB2", "Acessórios jovens", "Contraste forte para bolsas e capinhas.", ""],
  ]),
  ...P("Tons terrosos", [
    ["Barro", "#F1E3D3 #D8A47F #B56B45 #7A4B33 #3E2C23", "Cestos e jogos americanos", "Combina com fio de algodão cru.", ""],
    ["Outono", "#F3D9B1 #E09F3E #9E2A2B #540B0E #335C67", "Decoração de outono", "Mostarda e vinho com azul petróleo.", ""],
    ["Canela", "#F5E6D8 #DDB892 #B08968 #7F5539 #9C6644", "Ursinhos e bonecos", "Tons de canela para pelagem.", ""],
    ["Mata", "#E9EDC9 #CCD5AE #A3B18A #588157 #3A5A40", "Decoração natural", "Verdes de folhas e musgo.", ""],
    ["Caramelo e oliva", "#F6EEE3 #E0C097 #B5835A #6B705C #3F4238", "Mantas e pufes", "Oliva escuro só nas bordas.", ""],
  ]),
];

export function paletteByKey(key: string | null | undefined): Palette | undefined {
  return key ? allPalettes().find((p) => p.key === key) : undefined;
}

// Paletas extras publicadas pela administração (carregadas do banco)
let extra: Palette[] = [];
export function setExtraPalettes(list: Palette[]) { extra = list; }
export function allPalettes(): Palette[] { return [...PALETTES, ...extra]; }
export const PALETTE_CATEGORIES = Array.from(new Set(PALETTES.map((p) => p.category)));
