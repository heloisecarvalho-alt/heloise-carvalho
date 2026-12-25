/* Personalização para Juliana; configuração funcional do fornecedor preservada. */
window.ZB_CONFIG = {
  "id": "agendalume-041",
  "nome": "Agenda Lume | Juliana",
  "titulo": "Manicure e depilação • Agenda e caixa",
  "cor": "#803D50",
  "descricao": "Seus atendimentos, clientes, serviços e controle financeiro em um só lugar.",
  "entidades": [
    {
      "id": "clientes",
      "nome": "Cliente",
      "plural": "Clientes",
      "campos": [
        {
          "id": "nome",
          "rotulo": "Nome",
          "tipo": "texto",
          "obrig": true
        },
        {
          "id": "telefone",
          "rotulo": "Telefone / WhatsApp",
          "tipo": "tel"
        },
        {
          "id": "email",
          "rotulo": "E-mail",
          "tipo": "email"
        },
        {
          "id": "nascimento",
          "rotulo": "Data de nascimento",
          "tipo": "data",
          "exDias": [
            -22000,
            -6500
          ]
        },
        {
          "id": "formato",
          "rotulo": "Formato preferido",
          "tipo": "sel",
          "opcoes": [
            "Quadrado",
            "Amendoado",
            "Bailarina",
            "Stiletto",
            "Redondo"
          ]
        },
        {
          "id": "cor",
          "rotulo": "Cores preferidas",
          "tipo": "texto",
          "ex": [
            "Nude",
            "Vermelho clássico",
            "Francesinha",
            "Rosa bebê",
            "Preto"
          ]
        },
        {
          "id": "obs",
          "rotulo": "Observações",
          "tipo": "longo"
        }
      ],
      "colunas": [
        "nome",
        "telefone",
        "formato",
        "cor"
      ],
      "ordem": "nome",
      "exN": 10,
      "periodo": null
    },
    {
      "id": "servicos",
      "nome": "Serviço",
      "plural": "Serviços",
      "ordem": "nome",
      "periodo": null,
      "exN": 9,
      "campos": [
        {
          "id": "nome",
          "rotulo": "Serviço",
          "tipo": "texto",
          "obrig": true,
          "exFixo": [
            "Mão simples",
            "Pé simples",
            "Pé e mão",
            "Alongamento em gel",
            "Fibra de vidro",
            "Manutenção",
            "Banho de gel",
            "Esmaltação em gel",
            "Nail art (por unha)"
          ]
        },
        {
          "id": "preco",
          "rotulo": "Preço",
          "tipo": "moeda",
          "obrig": true,
          "exFixo": [
            35,
            40,
            70,
            150,
            170,
            90,
            80,
            60,
            5
          ]
        },
        {
          "id": "duracao",
          "rotulo": "Duração",
          "tipo": "numero",
          "sufixo": "min",
          "exFixo": [
            40,
            45,
            80,
            120,
            150,
            90,
            60,
            50,
            10
          ]
        },
        {
          "id": "ativo",
          "rotulo": "Ativo",
          "tipo": "simnao",
          "padrao": true,
          "exProb": 1
        }
      ],
      "colunas": [
        "nome",
        "preco",
        "duracao",
        "ativo"
      ]
    },
    {
      "id": "agenda",
      "nome": "Agendamento",
      "plural": "Agendamentos",
      "titulo": "cliente",
      "exN": 110,
      "ordem": "-data",
      "ordem2": "hora",
      "vista": "agenda",
      "campos": [
        {
          "id": "cliente",
          "rotulo": "Cliente",
          "tipo": "ref",
          "obrig": true,
          "ref": "clientes"
        },
        {
          "id": "data",
          "rotulo": "Data",
          "tipo": "data",
          "obrig": true,
          "padrao": "hoje",
          "exDias": [
            -80,
            12
          ],
          "exHoje": 0.07
        },
        {
          "id": "hora",
          "rotulo": "Horário",
          "tipo": "hora",
          "obrig": true
        },
        {
          "id": "servicos",
          "rotulo": "Serviços",
          "tipo": "itens",
          "ex": [
            [
              "Mão simples",
              35,
              1
            ],
            [
              "Pé simples",
              40,
              1
            ],
            [
              "Pé e mão",
              70,
              1
            ],
            [
              "Alongamento em gel",
              150,
              1
            ],
            [
              "Fibra de vidro",
              170,
              1
            ],
            [
              "Manutenção",
              90,
              1
            ],
            [
              "Banho de gel",
              80,
              1
            ],
            [
              "Esmaltação em gel",
              60,
              1
            ],
            [
              "Nail art (por unha)",
              5,
              1
            ]
          ],
          "exMax": 2,
          "colDesc": "Serviço",
          "fonte": "servicos"
        },
        {
          "id": "status",
          "rotulo": "Situação",
          "tipo": "sel",
          "obrig": true,
          "opcoes": [
            "Agendado",
            "Confirmado",
            "Atendido",
            "Faltou",
            "Cancelado"
          ],
          "exPeso": [
            0.08,
            0.07,
            0.72,
            0.06,
            0.07
          ]
        },
        {
          "id": "pagamento",
          "rotulo": "Pagamento",
          "tipo": "sel",
          "opcoes": [
            "Pix",
            "Dinheiro",
            "Cartão de débito",
            "Cartão de crédito",
            "A receber"
          ],
          "exPeso": [
            0.42,
            0.14,
            0.16,
            0.18,
            0.1
          ]
        },
        {
          "id": "obs",
          "rotulo": "Observações",
          "tipo": "longo"
        }
      ],
      "colunas": [
        "cliente",
        "data",
        "hora",
        "servicos",
        "status"
      ],
      "filtros": [
        "status",
        "pagamento"
      ],
      "agenda": {
        "data": "data",
        "hora": "hora",
        "mostrar": [
          "servicos",
          "status"
        ]
      },
      "imprimir": {
        "titulo": "Recibo",
        "campos": [
          "cliente",
          "data",
          "hora",
          "pagamento"
        ],
        "assinaturas": [
          "Assinatura do estabelecimento"
        ]
      },
      "exAjuste": [
        {
          "se": [
            "data",
            "futuro"
          ],
          "campo": "status",
          "valor": [
            "Agendado",
            "Confirmado",
            "Confirmado"
          ]
        },
        {
          "se": [
            [
              "data",
              "passado"
            ],
            [
              "status",
              "em",
              [
                "Agendado",
                "Confirmado"
              ]
            ]
          ],
          "campo": "status",
          "valor": "Atendido"
        }
      ]
    },
    {
      "id": "despesas",
      "nome": "Despesa",
      "fem": true,
      "plural": "Despesas",
      "exN": 18,
      "campos": [
        {
          "id": "descricao",
          "rotulo": "Descrição",
          "tipo": "texto",
          "obrig": true,
          "ex": [
            "Gel e primer",
            "Esmaltes",
            "Lixas e palitos",
            "Cabine UV",
            "Aluguel do espaço",
            "Material descartável",
            "Anúncio no Instagram"
          ]
        },
        {
          "id": "categoria",
          "rotulo": "Categoria",
          "tipo": "sel",
          "opcoes": [
            "Produtos",
            "Aluguel",
            "Contas",
            "Equipamentos",
            "Marketing",
            "Outros"
          ]
        },
        {
          "id": "valor",
          "rotulo": "Valor",
          "tipo": "moeda",
          "obrig": true,
          "faixa": [
            40,
            900
          ]
        },
        {
          "id": "data",
          "rotulo": "Vencimento",
          "tipo": "data",
          "obrig": true,
          "padrao": "hoje",
          "exDias": [
            -80,
            15
          ]
        },
        {
          "id": "situacao",
          "rotulo": "Situação",
          "tipo": "sel",
          "opcoes": [
            "Em aberto",
            "Pago"
          ],
          "exPeso": [
            0.3,
            0.7
          ]
        }
      ],
      "colunas": [
        "descricao",
        "categoria",
        "data",
        "valor",
        "situacao"
      ],
      "filtros": [
        "situacao",
        "categoria"
      ],
      "exAjuste": [
        {
          "se": [
            "data",
            "passado"
          ],
          "campo": "situacao",
          "valor": "Pago"
        }
      ]
    }
  ],
  "painel": {
    "cartoes": [
      {
        "rotulo": "Agendamentos hoje",
        "ent": "agenda",
        "op": "contar",
        "campo": null,
        "onde": [
          [
            "data",
            "hoje"
          ],
          [
            "status",
            "fora",
            [
              "Cancelado"
            ]
          ]
        ]
      },
      {
        "rotulo": "Faturado no mês",
        "ent": "agenda",
        "op": "somar",
        "campo": "servicos",
        "onde": [
          [
            "data",
            "mes"
          ],
          [
            "status",
            "=",
            "Atendido"
          ]
        ]
      },
      {
        "rotulo": "A receber",
        "ent": "agenda",
        "op": "somar",
        "campo": "servicos",
        "onde": [
          [
            "pagamento",
            "=",
            "A receber"
          ],
          [
            "status",
            "=",
            "Atendido"
          ]
        ]
      },
      {
        "rotulo": "Despesas do mês",
        "ent": "despesas",
        "op": "somar",
        "campo": "valor",
        "onde": [
          [
            "data",
            "mes"
          ]
        ]
      },
      {
        "rotulo": "Clientes cadastrados",
        "ent": "clientes",
        "op": "contar"
      }
    ],
    "graficos": [
      {
        "titulo": "Faturamento por mês",
        "ent": "agenda",
        "por": "mes",
        "somar": "servicos",
        "onde": [
          [
            "status",
            "=",
            "Atendido"
          ]
        ]
      },
      {
        "titulo": "Por forma de pagamento (mês)",
        "ent": "agenda",
        "por": "pagamento",
        "somar": "servicos",
        "onde": [
          [
            "status",
            "=",
            "Atendido"
          ]
        ],
        "periodo": "mes",
        "tipo": "pizza"
      }
    ],
    "listas": [
      {
        "titulo": "Agendamentos de hoje",
        "ent": "agenda",
        "onde": [
          [
            "data",
            "hoje"
          ]
        ],
        "ordem": "hora",
        "mostrar": [
          "hora",
          "servicos",
          "status"
        ],
        "limite": 10,
        "vazio": "Nada marcado para hoje."
      },
      {
        "titulo": "Aniversariantes do mês",
        "ent": "clientes",
        "onde": [
          [
            "nascimento",
            "aniversarioMes"
          ]
        ],
        "ordem": "nome",
        "mostrar": [
          "telefone",
          "nascimento"
        ],
        "vazio": "Ninguém faz aniversário este mês."
      },
      {
        "titulo": "Contas em aberto",
        "ent": "despesas",
        "onde": [
          [
            "situacao",
            "=",
            "Em aberto"
          ]
        ],
        "ordem": "data",
        "mostrar": [
          "data",
          "categoria"
        ],
        "valor": "valor"
      }
    ]
  },
  "relatorios": [
    {
      "titulo": "Faturamento por forma de pagamento",
      "ent": "agenda",
      "por": "pagamento",
      "somar": "servicos",
      "onde": [
        [
          "status",
          "=",
          "Atendido"
        ]
      ],
      "tipo": "pizza"
    },
    {
      "titulo": "Faturamento por mês",
      "ent": "agenda",
      "por": "mes",
      "somar": "servicos",
      "onde": [
        [
          "status",
          "=",
          "Atendido"
        ]
      ]
    },
    {
      "titulo": "Atendimentos por dia da semana",
      "ent": "agenda",
      "por": "dsem",
      "somar": null,
      "onde": [
        [
          "status",
          "=",
          "Atendido"
        ]
      ]
    },
    {
      "titulo": "Agendamentos por situação",
      "ent": "agenda",
      "por": "status",
      "somar": null
    },
    {
      "titulo": "Quem mais gerou faturamento (cliente)",
      "ent": "agenda",
      "por": "cliente",
      "somar": "servicos",
      "onde": [
        [
          "status",
          "=",
          "Atendido"
        ]
      ],
      "limite": 10
    },
    {
      "titulo": "Despesas por categoria",
      "ent": "despesas",
      "por": "categoria",
      "somar": "valor",
      "tipo": "pizza"
    }
  ],
  "marca": {
    "nome": "Agenda Lume | Juliana",
    "cor": "#803D50",
    "sub": "Manicure e depilação • Agenda e caixa"
  }
};
