const catalog = [
  {
    "id": "barbaro-redemoinho",
    "name": "Redemoinho",
    "hero": "Bárbaro",
    "portrait": "assets/barbarian.webp",
    "guide": "https://maxroll.gg/d4/build-guides/whirlwind-barbarian-guide",
    "variants": [
      {
        "id": "referencia",
        "name": "Endgame",
        "items": [
          {
            "id": "helm",
            "slot": "Elmo",
            "base": "Elmo Lendário",
            "name": "Aspecto a confirmar",
            "group": "Equipamentos",
            "side": "left",
            "image": "assets/helm.svg",
            "origin": "",
            "source": ""
          },
          {
            "id": "strength",
            "slot": "Peitoral",
            "base": "Armadura de Peito Lendária",
            "name": "Strength",
            "group": "Equipamentos",
            "side": "left",
            "image": "assets/strength.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "crushing",
            "slot": "Luvas",
            "base": "Luvas Lendárias",
            "name": "Crushing",
            "group": "Equipamentos",
            "side": "left",
            "image": "assets/crushing.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "might",
            "slot": "Calças",
            "base": "Calças Lendárias",
            "name": "Might",
            "group": "Equipamentos",
            "side": "left",
            "image": "assets/might.webp",
            "origin": "Complete Dark Ravine para desbloquear o aspecto no Códice.",
            "source": "https://d4guides.gg/en/database/aspects/aspect-of-might"
          },
          {
            "id": "steadfast",
            "slot": "Botas",
            "base": "Botas Lendárias",
            "name": "Steadfast Berserker’s",
            "group": "Equipamentos",
            "side": "left",
            "image": "assets/steadfast.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "channeling",
            "slot": "Arma de duas mãos",
            "base": "Maça de Duas Mãos Lendária",
            "name": "Channeling",
            "group": "Equipamentos",
            "side": "left",
            "image": "assets/channeling.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "amulet",
            "slot": "Amuleto",
            "base": "Amuleto Lendário",
            "name": "Aspecto a confirmar",
            "group": "Equipamentos",
            "side": "right",
            "image": "assets/amulet.svg",
            "origin": "",
            "source": ""
          },
          {
            "id": "empowerment",
            "slot": "Anel 1",
            "base": "Anel Lendário",
            "name": "Empowerment",
            "group": "Equipamentos",
            "side": "right",
            "image": "assets/empowerment.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "fury",
            "slot": "Anel 2",
            "base": "Anel Lendário",
            "name": "Berserk Fury",
            "group": "Equipamentos",
            "side": "right",
            "image": "assets/fury.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "heavy",
            "slot": "Arma de haste",
            "base": "Arma de Haste Lendária",
            "name": "Heavy Hitting",
            "group": "Equipamentos",
            "side": "right",
            "image": "assets/heavy.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "edgemaster",
            "slot": "Arma de uma mão",
            "base": "Espada Lendária",
            "name": "Edgemaster’s",
            "group": "Equipamentos",
            "side": "right",
            "image": "assets/edgemaster.webp",
            "origin": "Complete Oldstones para desbloquear o aspecto no Códice.",
            "source": "https://d4guides.gg/en/database/aspects/edgemasters-aspect"
          },
          {
            "id": "fate",
            "slot": "Arma de uma mão II",
            "base": "Espada Lendária",
            "name": "Elemental Fate",
            "group": "Equipamentos",
            "side": "right",
            "image": "assets/fate.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "cir",
            "slot": "Runa",
            "base": "Runa",
            "name": "Cir",
            "group": "Runas",
            "side": "",
            "image": "assets/cir.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "qua",
            "slot": "Runa",
            "base": "Runa",
            "name": "Qua",
            "group": "Runas",
            "side": "",
            "image": "assets/qua.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "moni",
            "slot": "Runa",
            "base": "Runa",
            "name": "Moni",
            "group": "Runas",
            "side": "",
            "image": "assets/moni.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "gar",
            "slot": "Runa",
            "base": "Runa",
            "name": "Gar",
            "group": "Runas",
            "side": "",
            "image": "assets/gar.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "skill1",
            "slot": "Habilidade",
            "base": "Habilidade da barra",
            "name": "Posição 1",
            "group": "Habilidades",
            "side": "",
            "image": "assets/skill1.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "skill2",
            "slot": "Habilidade",
            "base": "Habilidade da barra",
            "name": "Posição 2",
            "group": "Habilidades",
            "side": "",
            "image": "assets/skill2.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "skill3",
            "slot": "Habilidade",
            "base": "Habilidade da barra",
            "name": "Posição 3",
            "group": "Habilidades",
            "side": "",
            "image": "assets/skill3.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "skill4",
            "slot": "Habilidade",
            "base": "Habilidade da barra",
            "name": "Posição 4",
            "group": "Habilidades",
            "side": "",
            "image": "assets/skill4.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "skill5",
            "slot": "Habilidade",
            "base": "Habilidade da barra",
            "name": "Posição 5",
            "group": "Habilidades",
            "side": "",
            "image": "assets/skill5.webp",
            "origin": "",
            "source": ""
          },
          {
            "id": "skill6",
            "slot": "Habilidade",
            "base": "Habilidade da barra",
            "name": "Posição 6",
            "group": "Habilidades",
            "side": "",
            "image": "assets/skill6.webp",
            "origin": "",
            "source": ""
          }
        ]
      }
    ]
  }
];
