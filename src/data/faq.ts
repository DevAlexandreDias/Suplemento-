/**
 * Respostas gerais. Prazos, valores e regras específicas da loja estão
 * marcados com [loja] e precisam ser confirmados pelo cliente.
 */
export interface FaqItem { q: string; a: string; todo?: boolean }
export interface FaqGroup { title: string; items: FaqItem[] }

export const faq: FaqGroup[] = [
  {
    title: 'Pedidos e entrega',
    items: [
      {
        q: 'Quanto tempo demora a entrega?',
        a: 'O prazo depende do CEP e da forma de envio escolhida, e aparece no checkout antes de você pagar. A loja ainda precisa informar as transportadoras e os prazos médios por região.',
        todo: true,
      },
      {
        q: 'Como acompanho meu pedido?',
        a: 'Depois da confirmação do pagamento, você recebe por e-mail o código de rastreio. O mesmo código fica disponível na área de pedidos.',
      },
      {
        q: 'Posso retirar na loja?',
        a: 'Depende de a loja oferecer retirada. Se houver, a opção aparece no checkout junto com o endereço e o horário.',
        todo: true,
      },
    ],
  },
  {
    title: 'Trocas e devoluções',
    items: [
      {
        q: 'Posso desistir da compra?',
        a: 'Sim. Em compras pela internet, você pode desistir em até 7 dias corridos a partir do recebimento, conforme o artigo 49 do Código de Defesa do Consumidor. O valor pago é devolvido integralmente.',
      },
      {
        q: 'E se o produto chegar danificado ou com lacre violado?',
        a: 'Não abra o produto. Fotografe a embalagem e entre em contato com o atendimento informando o número do pedido. A loja define o prazo para a troca.',
        todo: true,
      },
    ],
  },
  {
    title: 'Produtos',
    items: [
      {
        q: 'Onde vejo a tabela nutricional?',
        a: 'Na página de cada produto, na seção “Tabela nutricional”, e na lateral do rótulo. Neste protótipo, os valores são ilustrativos e serão substituídos pelos do rótulo aprovado.',
      },
      {
        q: 'Quanto devo consumir?',
        a: 'Siga o modo de uso indicado na embalagem e não exceda a recomendação diária. Para definir quantidade e horário para a sua rotina, consulte um nutricionista ou médico.',
      },
      {
        q: 'Os produtos têm glúten ou lactose?',
        a: 'Cada página de produto lista os ingredientes e os alertas de alérgenos, como “contém lactose” ou “não contém glúten”, do mesmo jeito que estão no rótulo.',
      },
    ],
  },
  {
    title: 'Pagamento',
    items: [
      {
        q: 'Quais formas de pagamento são aceitas?',
        a: 'O planejado é Pix, cartão de crédito e boleto. As condições de parcelamento dependem do gateway que a loja contratar.',
        todo: true,
      },
      {
        q: 'Meus dados de cartão ficam salvos no site?',
        a: 'Não. Os dados do cartão são digitados direto no ambiente do gateway de pagamento, que é certificado para isso. A loja não armazena número de cartão.',
      },
    ],
  },
]
