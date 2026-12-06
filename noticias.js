/* Bolsa de Night City · noticiero «Bolsa al Rojo Vivo» (N54)
   Plantillas por banda de mercado, ciclo de Wyckoff, sector y corpo (cuatro bolsas).
   [a|b|c] elige una opción al azar; {clave} se reemplaza con datos de la semana.
   {Clave} con mayúscula inicial capitaliza el valor. */
(function (G) {
  'use strict';
  const NC = G.NC = G.NC || {};
  const pick = (rng, a) => a[Math.floor(rng() * a.length)];

  const ANCLA = 'Lola Santángelo';
  const ANALISTA = 'Kenji «la Vela» Okafor';
  const CRONISTA = 'el Tano Ruiz';

  /* ---------------- apertura según el humor del día ---------------- */
  const INTRO = {
    panico: [
      '¡Buuuueeeenos días, Night City! Son las seis de la mañana del {dia} y, si estás escuchando esto desde un balcón de Marina Superior, alejate del borde, chumba. Soy {ancla}, esto es Bolsa al Rojo Vivo, y hoy el tablero está más rojo que el cielo de la Era del Rojo.',
      '¡Buuuenos días, Night City! Agarrá el café sintético, ajustá el implante auditivo y respirá hondo: soy {ancla}, esto es Bolsa al Rojo Vivo por N54, y esta semana los mercados se fueron por la alcantarilla con todo y ratas.',
      'Bueeeenos días, Night City... o lo que queda de ellos. Es {fecha} y los corredores de Charter Hill no saben si llamar a su arreglador o a Trauma Team. Soy {ancla} y esto es Bolsa al Rojo Vivo.'
    ],
    malo: [
      '¡Buuuueeeenos días, Night City! Es {dia} y los números vienen torcidos, como el precio del pienso en Heywood. Soy {ancla}, esto es Bolsa al Rojo Vivo, y te cuento quién sangró esta semana.',
      '¡Buuuenos días, Night City! Lluvia ácida en el pronóstico y rojo en las pantallas. Soy {ancla} y esto es Bolsa al Rojo Vivo, el único noticiero financiero que se emite blindado.',
      '¡Bueeeenos días, Night City! {Fecha}: semana fea para los que pusieron sus eddies en la bolsa en vez de en un buen chaleco blindado. Soy {ancla}, arrancamos.'
    ],
    mixto: [
      '¡Buuuueeeenos días, Night City! Es {dia}, el smog está en niveles «respirables» y los mercados no se deciden. Soy {ancla} y esto es Bolsa al Rojo Vivo por N54.',
      '¡Buuuenos días, Night City! Semana de esas en las que Tokio dice una cosa y Washington dice otra. Soy {ancla}, prendé el data term que vamos a los números.',
      'Bueeeenos días, Night City. {Fecha}. Ni pánico ni fiesta: el tablero se movió como un borracho saliendo de un bar de Pequeña China. Soy {ancla} y esto es Bolsa al Rojo Vivo.'
    ],
    bueno: [
      '¡Buuuueeeenos días, Night City! Es {fecha} y el verde volvió a las pantallas. Soy {ancla}, esto es Bolsa al Rojo Vivo, y hoy hasta los corpos de Charter Hill sonríen... con dientes de cromo.',
      '¡Buuuenos días, Night City! Si tenés acciones, hoy desayunás algo mejor que pienso. Soy {ancla} y esto es Bolsa al Rojo Vivo por N54.',
      '¡Bueeeenos días, Night City! Semana con viento a favor para los que se animaron a apostar. Soy {ancla}, agarrate que arrancamos.'
    ],
    euforia: [
      '¡Buuuuuueeeeeenos días, Night City! ¡Qué semana, chumbas! Es {fecha} y los índices volaron más alto que un AV-4 de Trauma Team. Soy {ancla}, esto es Bolsa al Rojo Vivo, ¡y hoy invita la casa!',
      '¡Buuuenos días, Night City! Fiesta en los mercados: los corredores de Marina Superior tiran eddies desde los balcones. Soy {ancla} y esto es Bolsa al Rojo Vivo.',
      '¡Bueeeenos días, Night City! Euforia total en las pantallas, y ya sabés lo que dicen: cuando el lustrabotas te recomienda acciones, es hora de revisar el blindaje. Soy {ancla}, arrancamos.'
    ]
  };

  /* ---------------- titulares de cada bolsa por banda ---------------- */
  const EXH = {
    ARA: {
      crash: [
        ['Pánico en Tokio: el {idx} se hunde {pct}', 'Un ataque con drones contra un convoy de la facción Kiji en la autopista de Kobe dejó doce muertos y la sospecha de una guerra abierta entre facciones. Los fondos japoneses vendieron todo lo que llevara el logo rojo. {Bot} fue la que más sangró ({botPct}).'],
        ['Rumores sobre la salud de Saburo: el {idx} pierde {pct}', 'Un screamsheet publicó que el viejo Saburo Arasaka no se presentó a su chequeo médico semanal. La corpo lo desmiente, pero nadie quiere quedarse con papeles de un imperio sin heredero claro. El índice cerró en {nivel}.'],
        ['Netwatch congela servidores de Arasaka: derrumbe del {idx}', 'Netwatch allanó tres nodos de datos ligados a Arasaka por sospechas de trabajar con una versión nueva del Asesino de Almas. Con la red de inteligencia ciega, los inversores huyeron y {bot} encabezó la caída ({botPct}).'],
        ['Sabotaje en Yokohama: el {idx} se desploma {pct}', 'Una bomba sucia paralizó el puerto de Yokohama y, con él, media logística de Arasaka. {Gob} declaró la emergencia y las aseguradoras ya hablan de «acto de guerra corporativa».'],
        ['Tokio corta el crédito: el {idx} cae {pct}', '{Gob}, socio histórico de Arasaka, suspendió las garantías de deuda tras una auditoría escandalosa. Sin el paraguas estatal, el mercado se vino abajo: {bot} perdió {botPct}.']
      ],
      bear: [
        ['La guerra de facciones pesa: el {idx} retrocede {pct}', 'La pelea por la sucesión entre Kiji, Taka y Hato volvió a escalar con despidos cruzados en Tokio y un vicepresidente «desaparecido». Los fondos prefieren mirar desde afuera.'],
        ['Danger Girl expone otra red de Arasaka: el {idx} baja {pct}', 'Michiko Sanderson apareció sonriendo en N54 después de desarmar una red de Arasaka que operaba como empresa de limpieza en {barrio}. El daño de imagen le pegó a todo el grupo.'],
        ['SovOil encarece el crudo y el {idx} afloja {pct}', 'El Comité Central de SovOil subió sin aviso el precio del crudo para Asia. Las plantas de Arasaka recortan turnos y los márgenes se achican.'],
        ['Mala semana en Tokio: el {idx} cede {pct}', 'Contratos de seguridad cancelados en Singapur y Manila, rumores de recortes en la vieja guardia y un yen corporativo flojo. {Bot} fue la más castigada ({botPct}).'],
        ['Suben las primas de seguro y el {idx} cae {pct}', 'Tras una seguidilla de ataques a convoyes en el Pacífico, las aseguradoras subieron las primas para toda la carga de Arasaka. El negocio de la seguridad se vuelve más caro de sostener.']
      ],
      lat: [
        ['Tokio en pausa: el {idx} se mueve {spct}', 'El mercado espera noticias sobre la salud de Saburo Arasaka y nadie quiere apostar fuerte. Volumen bajo, nervios altos.'],
        ['Rumores de cumbre entre Hanako y Kress: el {idx} sin rumbo ({spct})', 'Se habla de una reunión secreta para discutir la vuelta legal de Arasaka a los Nuevos Estados Unidos. Hasta que haya foto, los inversores miran desde la tribuna.'],
        ['Semana chata en la Bolsa Arasaka ({spct})', 'Ni buenas ni malas: balances mixtos, un par de contratos menores y mucho ruido en los screamsheets. {Top} fue la mejor ({topPct}); {bot}, la peor ({botPct}).'],
        ['El {idx} cierra en {nivel} tras una semana de dientes apretados', 'Las tres facciones se miden en silencio, nadie firma nada importante y el mercado no se decide ({spct}).']
      ],
      bull: [
        ['Arasaka cierra contratos en el Pacífico: el {idx} sube {pct}', 'La facción Kiji firmó acuerdos de seguridad portuaria con tres puertos del Pacífico. Las tropas de Arasaka vuelven a cobrar, aunque sea con uniforme prestado.'],
        ['Taka vende inteligencia en el Sudeste Asiático: el {idx} avanza {pct}', 'La facción Taka cerró contratos de contrainteligencia con tres gobiernos de la región. Los fondos leen caja fresca para todo el grupo.'],
        ['Acuerdo comercial Japón–Confederación del Pacífico: el {idx} gana {pct}', 'La firma abre rutas de carga entre Tokio y la costa oeste. {Top} lideró las subas con {topPct}.'],
        ['Hato consigue la paz sindical en Osaka: el {idx} sube {pct}', 'La facción Hato cerró un acuerdo con los sindicatos de las plantas de Osaka y Kobe. Menos paros, más producción y un mercado que respira.'],
        ['Tregua en la familia: el {idx} respira y sube {pct}', 'Saburo sentó a sus herederos a cenar en Tokio y, por ahora, nadie terminó envenenado. El mercado lo celebra.']
      ],
      euf: [
        ['¡Fiesta en Tokio! El {idx} vuela {pct}', 'Corre el rumor de que Saburo Arasaka nombrará heredero antes de fin de año y que la guerra de facciones se terminaría. Los fondos japoneses compraron todo lo que se movía. {Top} se disparó {topPct}.'],
        ['Arasaka vuelve a Europa por la puerta de atrás: el {idx} sube {pct}', 'El Teatro Europeo aprobó contratos de seguridad con subcontratistas «sin vínculos» con Arasaka. Todos saben quién está detrás, y a nadie le importa.'],
        ['Tokio pone la billetera: el {idx} se dispara {pct}', '{Gob} lanzó un programa de compras para sostener a sus campeones corporativos. Con la plata del Estado en el mercado, nadie quiere quedarse afuera.'],
        ['Paz a la vista con Washington: el {idx} explota {pct}', 'Filtraciones desde Washington hablan de un acuerdo que permitiría a Arasaka volver a operar legalmente en suelo estadounidense. Los papeles del grupo se fueron a las nubes.'],
        ['Contrato récord con la Confederación del Pacífico: el {idx} trepa {pct}', 'La Confederación encargó seguridad, inteligencia y logística para reconstruir sus puertos. Es el paquete más grande de la posguerra y las tres facciones lo festejan.']
      ]
    },
    MIL: {
      crash: [
        ['Kress audita a Militech: el {idx} se desploma {pct}', 'La Administración Kress ordenó una auditoría completa de los contratos de defensa tras descubrirse armas de Militech en manos de los dos bandos de una guerra en Sudamérica. Lundee prometió «colaborar», con los dientes apretados.'],
        ['Ataque cerca de la Base de NorCal: el {idx} cae {pct}', 'Un comando sin identificar voló un depósito de munición de Militech cerca de la Base militar de NorCal. Washington habla de terrorismo; los accionistas, de pérdidas.'],
        ['Recorte del presupuesto militar: derrumbe del {idx}', 'El Congreso de los Nuevos Estados Unidos recortó defensa para financiar la reconstrucción. Militech pierde contratos por miles de millones y el mercado se lo cobra en una sola semana.'],
        ['Motín en una base de Militech: el {idx} se hunde {pct}', 'Un batallón de mercenarios de Militech se amotinó en el desierto de Nevada por sueldos atrasados. Hubo muertos y videos en todas las redes, y la imagen de «la fuerza confiable de la Unión» quedó por el piso.'],
        ['Se filtran planos de armamento: el {idx} se desploma {pct}', 'Un netrunner publicó en la Red los planos de la nueva línea de fusiles inteligentes de Militech. Cualquier taller de la zona de combate ya los está copiando, y los contratos de exclusividad valen la mitad.']
      ],
      bear: [
        ['Lundee bajo la lupa del Congreso: el {idx} retrocede {pct}', 'Una comisión del Congreso citó a Donald Lundee por sobreprecios en la reconstrucción. No hay cargos todavía, pero el mercado no espera a la sentencia.'],
        ['Washington sube las tasas y el {idx} cae {pct}', 'La Reserva Federal reconstituida subió las tasas para frenar la inflación de la reconstrucción. Crédito más caro para la industria de defensa y contratos que se postergan.'],
        ['Militech pierde una licitación en el Golfo: el {idx} baja {pct}', 'Un emirato eligió a una empresa de seguridad europea para custodiar sus puertos. Es el tercer contrato que Militech pierde este trimestre fuera de la Unión.'],
        ['Escándalo de sobornos en el Congreso: el {idx} pierde {pct}', 'Un screamsheet publicó la lista de senadores que cobran de Militech. Kress prometió «limpiar la casa» y el mercado se puso nervioso.'],
        ['Emboscada a un convoy de Militech: el {idx} cede {pct}', 'Una pandilla de {banda} emboscó un convoy de munición en la autopista. No se perdió mucho, pero las aseguradoras subieron las primas y los márgenes se achican.']
      ],
      lat: [
        ['Washington espera el discurso de Kress: el {idx} se mueve {spct}', 'La presidenta habla el viernes sobre el presupuesto de defensa. Hasta entonces, nadie arriesga.'],
        ['Semana sin rumbo para Militech ({spct})', 'Contratos chicos, un par de demostraciones de armas y mucho ruido en los screamsheets. El papel se movió de costado.'],
        ['El {idx} cierra en {nivel}, casi sin cambios', 'Los corredores de Washington pasaron la semana mirando pantallas y tomando café sintético. «La calma antes de algo», dicen los veteranos.'],
        ['Tablas en Washington: el {idx} {spct}', 'Militech compra una armería en Arizona, vende una flota de AV viejos y el mercado bosteza.']
      ],
      bull: [
        ['Nuevo paquete de defensa: el {idx} sube {pct}', 'El Congreso aprobó fondos para patrullar las autopistas de la reunificación. Militech se queda con la parte grande.'],
        ['Militech gana la seguridad de la reconstrucción de Night City: el {idx} sube {pct}', 'El Consejo Municipal contrató a Militech para custodiar las obras del centro. La competencia japonesa, afuera.'],
        ['Pedido de drones para la frontera: el {idx} avanza {pct}', 'La Unión encargó a Militech una flota de drones de vigilancia para la frontera con los Estados Libres. Contrato a diez años, pago garantizado.'],
        ['Militech arma a la Confederación del Pacífico: el {idx} gana {pct}', 'La Confederación eligió el armamento de Militech para su guardia costera. Lundee lo vendió como «una victoria sobre Tokio».']
      ],
      euf: [
        ['¡Washington en llamas, de las buenas! El {idx} vuela {pct}', 'Pedidos récord de armamento por la tensión con Arasaka en el Pacífico. Lundee apareció en N54 con un habano y una sonrisa.'],
        ['Militech custodiará la costa oeste: el {idx} sube {pct}', 'Las fuerzas de Militech protegerán las rutas comerciales de la Confederación del Pacífico durante cinco años. El papel se fue para arriba.'],
        ['La Unión duplica el gasto militar: el {idx} explota {pct}', 'Kress firmó el mayor presupuesto de defensa desde la Cuarta Guerra Corporativa. Todo el mundo sabe quién se lleva los contratos.'],
        ['Militech compra a su competencia: el {idx} trepa {pct}', 'Militech absorbió a un fabricante texano de armas inteligentes. Con el monopolio a la vista, los fondos compraron sin preguntar.']
      ]
    },
    AME: {
      crash: [
        ['Los Estados Libres cierran la frontera comercial: el {idx} pierde {pct}', 'Texas y otros Estados Libres impusieron aranceles de emergencia a los productos de los Nuevos Estados Unidos. Petrochem y Rocklin quedaron atrapadas en el medio y el resto del mercado cayó detrás.'],
        ['Corrida bancaria en Washington: el {idx} se hunde {pct}', 'Un banco federal de reconstrucción congeló los retiros tras un fraude de miles de millones. El pánico se contagió a todo el Mercado Americano: {bot} perdió {botPct}.'],
        ['Plaga en el trigo modificado: el {idx} se desploma {pct}', 'Un hongo mutante arrasó los campos del Medio Oeste. Sin trigo no hay CHOOH2 ni pienso, y la cadena entera se vino abajo. {Bot} encabezó la caída ({botPct}).'],
        ['Apagón de la Red en la costa oeste: el {idx} cae {pct}', 'Un ataque a los nodos de Ziggurat dejó a media costa oeste sin datos durante dos días. Sin red no hay ventas, ni pagos, ni bolsa.'],
        ['Ataque nómada a una refinería: derrumbe del {idx}', 'Una familia nómada voló una refinería de Petrochem en represalia por un derrame. El incendio todavía se ve desde la autopista y {bot} perdió {botPct}.']
      ],
      bear: [
        ['Petrochem y Continental Brands vuelven a los tribunales: el {idx} baja {pct}', 'Youngblood presentó otra demanda por «el robo del siglo». Los abogados cobran, los accionistas pierden.'],
        ['Paro de camioneros nómadas: el {idx} retrocede {pct}', 'Las familias nómadas que mueven la carga entre ciudades pararon por los ataques en las autopistas. Sin camiones no hay entregas, y sin entregas no hay ganancias.'],
        ['Semana áspera en Night City: el {idx} cede {pct}', 'Investigaciones del Congreso, un par de balances flojos y rumores de despidos. {Bot} fue la más castigada ({botPct}).'],
        ['Sube el CHOOH2 y el {idx} pierde {pct}', 'Petrochem subió el precio del combustible y todo lo que se mueve en la Unión cuesta más. Las corpos que venden al consumo lo sienten primero.'],
        ['El consumo se enfría: el {idx} baja {pct}', 'Las ventas de las tiendas Oasis cayeron por tercer mes seguido y la clase media aprieta el cinturón. {Bot} fue la que peor lo pasó ({botPct}).']
      ],
      lat: [
        ['Semana sin rumbo en el Mercado Americano ({spct})', 'Datos de empleo mixtos, contratos chicos y mucho ruido. {Top} fue la mejor ({topPct}); {bot}, la peor ({botPct}).'],
        ['Tablas en Night City: el {idx} {spct}', 'Petrochem compra, Continental Brands promete, Network 54 grita y el mercado bosteza.'],
        ['El {idx} cierra en {nivel} esperando los balances', 'Biotechnica y Rocklin presentan resultados la semana que viene. Hasta entonces, los fondos miran desde la tribuna ({spct}).'],
        ['Ruido político y poco volumen: el {idx} {spct}', 'Debates en el Congreso, rumores sobre Texas y una tormenta ácida en el Medio Oeste. Mucho titular y poca plata en movimiento.']
      ],
      bull: [
        ['Otro territorio vuelve a la Unión: el {idx} gana {pct}', 'La reincorporación de un territorio más a los Nuevos Estados Unidos abre mercados, contratos y rutas. {Top} lideró las subas con {topPct}.'],
        ['Cosecha récord de trigo modificado: el {idx} avanza {pct}', 'El T. megasuavis rindió como nunca en el Medio Oeste. Más CHOOH2, más pienso, más margen.'],
        ['Consumo firme en los Nuevos Estados Unidos: el {idx} sube {pct}', 'Las ventas de las tiendas Oasis, el cromo de Rocklin y las tarjetas de Trauma Team muestran una clase media que, contra todo pronóstico, sigue gastando.'],
        ['Ziggurat conecta otra ciudad: el {idx} sube {pct}', 'Una CitiNet más entra en servicio y los datos vuelven a circular. Publicidad, pagos y apuestas: todo se mueve más rápido. {Top} lideró con {topPct}.'],
        ['Rating récord en N54: el {idx} avanza {pct}', 'La final de un reality de ciberpsicosis rompió todas las mediciones. Los anunciantes pagan lo que sea y el mercado lo festeja.']
      ],
      euf: [
        ['Kress anuncia la gran desregulación: el {idx} explota {pct}', 'La presidenta firmó un paquete que libera a las corpos nacionales de media docena de controles. Los abogados lloran, los accionistas brindan.'],
        ['Acercamiento con Texas: el {idx} trepa {pct}', 'Rumores firmes de un acuerdo entre Washington y el Estado Libre de Texas. Petrochem y Rocklin, las dos texanas, se llevaron la tapa.'],
        ['Lluvia de eurodólares: el {idx} sube {pct} con los estímulos', 'Washington imprimió plata para reconstruir puentes, puertos y ciudades. Mucha de esa plata terminó, como siempre, en la bolsa.'],
        ['Biotechnica presenta un trigo que crece en el desierto: el {idx} vuela {pct}', 'Si el cultivo funciona, medio país vuelve a ser fértil. Los fondos compraron todo lo que tuviera que ver con comida, combustible o transporte. {Top} se disparó {topPct}.']
      ]
    },
    EXT: {
      crash: [
        ['Sabotaje en un oleoducto siberiano: el {idx} se hunde {pct}', 'Una explosión cortó el principal oleoducto de SovOil en Siberia. El Comité Central habla de «sabotaje extranjero» y el crudo para Asia se frenó en seco. {Bot} fue la que más sangró ({botPct}).'],
        ['Purga en el Comité Central: el {idx} se desploma {pct}', 'Tres directores de SovOil desaparecieron después de una reunión a puertas cerradas en Moscú. Nadie sabe quién manda y los fondos extranjeros salieron corriendo.'],
        ['Sanciones del Teatro Europeo: el {idx} cae {pct}', 'La Comunidad Económica Europea congeló los activos de las corpos rusas en sus bancos. Sin acceso a eurodólares, el mercado se vino abajo.'],
        ['Drones Savanna fuera de control: derrumbe del {idx}', 'Una actualización defectuosa hizo que cientos de drones de Zhirafa ignoraran a sus operadores en el puerto de Vladivostok. Hubo heridos, videos y una ola de cancelaciones. {Bot} perdió {botPct}.'],
        ['El crudo se desploma y arrastra al {idx}: cae {pct}', 'La caída del consumo en Asia hundió el precio del petróleo. Para un mercado que vive de SovOil, es la peor noticia posible.']
      ],
      bear: [
        ['El rublo corporativo pierde terreno: el {idx} retrocede {pct}', 'Moscú imprimió de más para pagar sus guerras de frontera. Los inversores extranjeros cobran menos y venden.'],
        ['{Gob} sube los impuestos a la exportación: el {idx} baja {pct}', 'Moscú necesita caja y se la saca a las corpos que venden afuera. {Bot} fue la más castigada ({botPct}).'],
        ['Puerto de Vladivostok congelado: el {idx} cede {pct}', 'Una ola de frío dejó el puerto inoperable dos semanas. Zhirafa no puede despachar drones y SovOil acumula barriles.'],
        ['Corrupción en las licitaciones de Moscú: el {idx} pierde {pct}', 'Un screamsheet europeo publicó cómo se reparten los contratos estatales rusos. Nada nuevo, pero los fondos extranjeros se ponen nerviosos.'],
        ['Tensión con Japón en el Pacífico: el {idx} afloja {pct}', 'Barcos de Arasaka y de la flota rusa se cruzaron demasiado cerca en el mar de Japón. Nadie disparó, pero las primas de seguro de la carga se dispararon.']
      ],
      lat: [
        ['Moscú negocia, el {idx} espera ({spct})', 'SovOil discute precios con la Confederación del Pacífico y nadie quiere mover fichas hasta ver los números finales.'],
        ['Semana chata en el Mercado Extranjero ({spct})', 'Pocos negocios, mucho rumor y un frío que no deja trabajar. {Top} fue la mejor ({topPct}); {bot}, la peor ({botPct}).'],
        ['El {idx} cierra en {nivel}, sin rumbo', 'Los corredores extranjeros miran a Washington y a Tokio antes de decidir qué hacer con lo suyo.'],
        ['Rumores de reformas en el Kremlin: el {idx} {spct}', 'Se habla de abrir el mercado a capitales extranjeros. Nadie lo cree del todo y nadie quiere quedarse afuera si pasa.']
      ],
      bull: [
        ['SovOil firma con Asia: el {idx} sube {pct}', 'El Comité Central cerró un contrato de suministro a diez años con tres países del Sudeste Asiático. Precio fijo y pago en eurodólares.'],
        ['Zhirafa vende drones a medio Asia: el {idx} avanza {pct}', 'Varios gobiernos encargaron flotas de drones Savanna para sus policías. Los inversores leen más orden y más negocio. {Top} lideró con {topPct}.'],
        ['Se abre la ruta del Ártico: el {idx} gana {pct}', 'El deshielo dejó libre todo el año la ruta marítima del norte. Menos días de viaje entre Europa y Asia, y Moscú cobra peaje.'],
        ['Moscú baja los impuestos corporativos: el {idx} sube {pct}', '{Gob} quiere atraer capitales y recortó impuestos a las corpos exportadoras. Los fondos extranjeros vuelven de a poco.']
      ],
      euf: [
        ['¡Fiebre del petróleo! El {idx} vuela {pct}', 'Un yacimiento nuevo en el Ártico promete crudo para medio siglo. SovOil lo anunció con fuegos artificiales sobre la Plaza Roja. {Top} se disparó {topPct}.'],
        ['Europa levanta las sanciones: el {idx} explota {pct}', 'La Comunidad Económica Europea normalizó el comercio con las corpos rusas. Los capitales que se habían ido vuelven todos juntos.'],
        ['Contrato del siglo con la Confederación del Pacífico: el {idx} trepa {pct}', 'Energía de SovOil y drones de Zhirafa para reconstruir los puertos del Pacífico. Es el paquete más grande que firmó Moscú desde la guerra.'],
        ['El crudo se va a las nubes: el {idx} sube {pct}', 'Un ataque a refinerías del Golfo disparó el precio del petróleo. Una desgracia para el mundo y una fiesta para Moscú.']
      ]
    }
  };
  /* Tirada natural de 1 (pifia) o de 60 (crítico): titulares especiales */
  const CISNE = {
    ARA: [
      ['CISNE NEGRO: el {idx} se derrumba {pct}', 'Una IA renegada saltó desde la antigua Red y tomó durante seis horas los sistemas de liquidación de la bolsa de Tokio. Cuando Netwatch logró cortarla, miles de órdenes ya se habían ejecutado solas. Nadie sabe qué buscaba. Nadie sabe si se fue.'],
      ['CISNE NEGRO: terremoto en Tokio y el {idx} pierde {pct}', 'Un sismo de magnitud 8 sacudió la bahía de Tokio y dañó la sede de Arasaka. Hay miles de evacuados y, por primera vez en décadas, se ven grietas literales en la torre.']
    ],
    MIL: [
      ['CISNE NEGRO: el {idx} se derrumba {pct}', 'El rostro corporativo de Militech fue asesinado en vivo durante una conferencia de prensa en Washington. Por la ley de rostros, la corpo quedó acéfala y legalmente expuesta. El pánico arrasó con todo.'],
      ['CISNE NEGRO: desastre en Nevada y el {idx} pierde {pct}', 'Un arma experimental de Militech se activó sola durante una prueba en el desierto y arrasó un pueblo entero. Hay demandas, hay audiencias en el Congreso y hay pánico.']
    ],
    AME: [
      ['CISNE NEGRO: apagón continental y el {idx} pierde {pct}', 'Un ataque coordinado a la red eléctrica dejó a media costa oeste a oscuras durante tres días. Sin luz no hay fábricas, ni bancos, ni bolsa.'],
      ['CISNE NEGRO: el {idx} se derrumba {pct}', 'Una IA renegada tomó los servidores de Ziggurat y publicó los historiales médicos de medio Night City. Demandas, pánico y una ciudad entera cambiando de contraseña.']
    ],
    EXT: [
      ['CISNE NEGRO: el {idx} se derrumba {pct}', 'Un golpe de palacio en el Kremlin dejó a Moscú sin gobierno durante cuatro días. Los tanques en la calle se vieron en todas las pantallas del mundo.'],
      ['CISNE NEGRO: desastre en Siberia y el {idx} pierde {pct}', 'Un pozo de SovOil explotó y el incendio se ve desde el espacio. Hay muertos, una nube tóxica camino a China y nadie sabe cuánto va a costar.']
    ]
  };
  const CRITICO = {
    ARA: [
      ['¡HISTÓRICO! El {idx} vuela {pct}', 'Saburo Arasaka apareció en público, rejuvenecido y sonriente, y anunció un plan de unidad entre las tres facciones. Nadie sabe cuánto va a durar. A nadie le importa: los papeles del grupo vivieron su mejor semana de la posguerra.'],
      ['¡HISTÓRICO! Tokio celebra: el {idx} sube {pct}', 'Japón y la Confederación del Pacífico firmaron una alianza económica total. Los fondos de medio mundo compraron sin mirar el precio.']
    ],
    MIL: [
      ['¡HISTÓRICO! El {idx} vuela {pct}', 'Militech firmó un contrato exclusivo para equipar a todas las fuerzas armadas de la Unión durante veinte años. Lundee lo llamó «el contrato del siglo».'],
      ['¡HISTÓRICO! Washington celebra: el {idx} sube {pct}', 'El Congreso aprobó el mayor plan de reconstrucción de la historia. Contratos para todos, y Militech custodiando cada uno.']
    ],
    AME: [
      ['¡HISTÓRICO! El {idx} vuela {pct}', 'Kress anunció la reunificación con el Estado Libre de Texas. Petrochem, Rocklin y medio mercado celebraron en los pisos de operación con CHOOH2 del bueno.'],
      ['¡HISTÓRICO! Night City celebra: el {idx} sube {pct}', 'La Unión y los Estados Libres firmaron un tratado de libre comercio total. Por primera vez desde el Colapso, un camión puede cruzar el continente sin pagar diez peajes armados.']
    ],
    EXT: [
      ['¡HISTÓRICO! El {idx} vuela {pct}', 'Moscú y Tokio firmaron un tratado de paz y comercio que nadie esperaba. Petróleo ruso por tecnología japonesa: el negocio del siglo.'],
      ['¡HISTÓRICO! Moscú celebra: el {idx} sube {pct}', 'La Unión levantó el embargo sobre la tecnología rusa. Zhirafa podrá vender drones en Norteamérica por primera vez en veinte años.']
    ]
  };

  /* ---------------- La Vela: lectura técnica (ciclo de Wyckoff) ---------------- */
  const TEC = {
    acum: [
      'Mi lectura: los grandes juntan papeles en silencio. Las caídas vienen con cada vez menos volumen y el piso aguanta. Huele a acumulación, chumbas.',
      'Rango lateral en {nivel}. Para mí, alguien grande está comprando todo lo que los nerviosos venden. Si rompe para arriba, no digan que no avisé.'
    ],
    dist: [
      'Ojo: esto tiene pinta de distribución. Los grandes venden en cada subida a los que entran tarde. Rango arriba, volumen raro, mucha fiesta en los screamsheets.',
      'Rango lateral en {nivel}, sí, pero no me gusta: cada rebote se vende rápido. Para mí los fondos están descargando. Cuidado con comprar techo.'
    ],
    spring: ['¿Viste esa caída que barrió todos los stops por debajo del piso del rango? En mi manual eso se llama spring: los grandes sacuden el árbol para juntar barato. Si la semana que viene rebota, me compro un traje nuevo.'],
    falla: ['Se rompió el piso. Lo que parecía acumulación era solo una pausa en la caída. Stops, chumbas, stops.'],
    sos: ['¡Signo de fuerza! El {idx} rompió el techo del rango con volumen. Terminó la acumulación y empieza la fase de suba: a partir de ahora, las bajas se compran.', 'Ruptura alcista limpia. Los que juntaron abajo ahora dejan correr la ganancia. Bienvenidos al markup.'],
    tend_up: ['Tendencia alcista sana: máximos y mínimos cada vez más altos. Mientras no pase nada raro, la tendencia es tu chumba.', 'Seguimos en alza: es la semana {pw} de la tendencia. No hay que pelearle a la corriente, pero tampoco dormirse.'],
    pullback: ['Retroceso dentro de una tendencia alcista. Para mí es una oportunidad: los grandes compran estas bajas.', 'Bajó, sí, pero sin romper nada importante. En tendencia alcista, las bajas son liquidación de temporada.'],
    correccion: ['Corrección fuerte, pero la tendencia de fondo sigue viva. No confundas un susto con un funeral.'],
    quiebre: ['Se quebró la tendencia alcista. Después de tantas semanas arriba, esto puede ser el comienzo de la distribución. Yo empezaría a asegurar ganancias.'],
    cisne: ['No hay gráfico que anticipe esto. Cisne negro: la tendencia anterior ya no importa. Protejan el capital.'],
    bc: ['Clímax comprador de manual: volumen descomunal, titulares eufóricos, hasta el lustrabotas comprando. Los grandes le están vendiendo a la multitud. Cuidado.', 'Esta euforia huele a techo. Cuando todo el mundo ya compró, ¿quién queda para comprar?'],
    agot_up: ['La tendencia alcista se quedó sin nafta. Muchas semanas arriba y ahora el precio ya no avanza: los grandes podrían estar repartiendo.'],
    utad: ['Ruptura alcista... ¿o trampa? Cuando el precio supera el techo de un rango después de semanas de distribución y no se sostiene, lo llamamos upthrust. Yo no compraría arriba.'],
    sow: ['Signo de debilidad: el {idx} perforó el piso del rango con volumen. La distribución terminó y empieza la fase de baja.', 'Se rompió el piso del rango. Los que vendieron arriba ya están afuera; los que compraron arriba, adentro y sufriendo.'],
    reacum: ['Sorpresa: lo que parecía distribución era re-acumulación. Ruptura alcista y nueva pata de suba. Hasta yo me equivoco, chumbas.'],
    tend_down: ['Tendencia bajista: máximos y mínimos cada vez más bajos. Cada rebote es una oportunidad para salir, no para entrar.', 'Es la semana {pw} de la tendencia bajista. No intentes agarrar el cuchillo mientras cae.'],
    rebote: ['Rebote de alivio dentro de la tendencia bajista. No te enamores.'],
    gato: ['Rebote del gato muerto: hasta un gato muerto rebota si lo tirás de bastante alto. La tendencia sigue siendo bajista.'],
    sc: ['¡Capitulación! Clímax vendedor con volumen de pánico: los débiles vendieron todo y los grandes compraron. Así suelen empezar los pisos.', 'Esto es lo que en mi oficio llamamos clímax vendedor: sangre en las calles. Los que tienen nervios de cromo compran acá.'],
    agot: ['Las ventas se secaron: el precio dejó de caer y se mueve de costado. Puede estar formándose una base.'],
    giro: ['¡Giro en V! Del pozo al cielo sin escalas. Pocas veces pasa, pero cuando pasa, hay que subirse.']
  };

  /* ---------------- noticias de corpos por sector y banda ---------------- */
  const SEC = {
    seguridad: {
      crash: [['{Corp} pierde un convoy entero', 'Un grupo de {banda} emboscó un convoy de {corp} en {barrio} y se llevó carga clasificada. Los clientes empiezan a preguntarse quién protege a los protectores ({spct}).'],
        ['Fuga de clientes en {corp}', 'Tres corpos rescindieron sus contratos de {prod} después de que un ejecutivo protegido apareciera flotando en la bahía. El papel se desploma {pct}.']],
      bear: [['{Corp} recorta personal', 'La división de {prod} despidió agentes en Night City. Más de uno ya ofrece sus servicios en los bares de {barrio} ({spct}).'],
        ['Video de abusos salpica a {corp}', 'Un video de agentes de {corp} golpeando civiles en {barrio} circula por Garden. Los abogados hacen horas extra ({spct}).']],
      bull: [['{Corp} gana un contrato jugoso', 'Una corpo de la costa oeste contrató {prod} de {corp} para custodiar su planta. Sube {pct}.'],
        ['{Corp} desbarata un atentado', 'Agentes de {corp} frustraron un ataque contra un ejecutivo en {barrio}. El video, convenientemente filtrado, es la mejor publicidad del año ({spct}).']],
      euf: [['{Corp} se queda con media seguridad del Pacífico', '{Rostro} cerró un paquete de contratos de {prod} que duplica la facturación. Los analistas tiran sus modelos y empiezan de nuevo ({spct}).'],
        ['Golpe maestro de {corp} contra {rival}', 'Una operación impecable dejó a {rival} sin su principal cliente, que ahora firma con {corp}. El papel vuela {pct}.']]
    },
    armas: {
      crash: [['Armas de {corp} en manos de pandilleros', 'Un cargamento de {prod} de {corp} terminó en poder de {banda}. Washington exige explicaciones y el papel se hunde {pct}.'],
        ['Explosión en un depósito de {corp}', 'Un incendio en {act} hizo volar munición por millones. Hay heridos y sospechas de sabotaje de {rival} ({spct}).']],
      bear: [['{Corp} pierde una licitación', 'El Pentágono reconstituido eligió un proveedor más barato para una partida de {prod}. Nadie comentó nada, pero en el piso ejecutivo de {corp} se oyeron gritos ({spct}).'],
        ['Fallas en un lote de {corp}', 'Fusiles de {corp} se trabaron en pleno combate en la frontera sur. Retiro del mercado y demandas en camino ({spct}).']],
      bull: [['{Corp} cierra ventas de {prod}', 'Pedidos firmes de varios Estados Libres. En las armerías de {barrio} ya se nota más stock... y precios más altos ({spct}).'],
        ['Exhibición de fuerza de {corp}', 'Una demostración con fuego real en el desierto dejó con la boca abierta a los compradores. Sube {pct}.']],
      euf: [['Pedido histórico para {corp}', 'Un gobierno extranjero encargó el arsenal completo de una brigada. {Rostro} habló de «la venta más importante de la posguerra» ({spct}).'],
        ['{Corp} humilla a {rival} en el campo de pruebas', 'Los ensayos comparativos muestran que el nuevo sistema de {corp} supera en todo al de {rival}. Los clientes se pasan en masa ({spct}).']]
    },
    biotec: {
      crash: [['Fuga en un laboratorio de {corp}', 'Una especie de reemplazo «con mejoras defensivas» escapó de {act}. Se reportan ataques a mascotas en {barrio} y el papel se desploma {pct}.'],
        ['{Corp} pierde una patente clave', 'Un tribunal anuló parte de las patentes de {prod}. {Rival} ya prepara versiones genéricas ({spct}).']],
      bear: [['Plaga en los cultivos de {corp}', 'Un hongo resistente afectó sus cepas de trigo. «Nada grave», dicen. El mercado no les cree del todo ({spct}).'],
        ['Ecologistas armados contra {corp}', 'Un grupo radical atacó {act}. Los daños son menores, pero la prima del seguro sube ({spct}).']],
      bull: [['{Corp} presenta una cepa nueva', 'Una variedad de trigo que aguanta la lluvia ácida promete mejores cosechas. Sube {pct}.'],
        ['Regalías récord para {corp}', 'Lo cobrado por {prod} superó lo esperado. {Rostro} anunció inversiones en restaurar ecosistemas... y en «defensas naturales» ({spct}).']],
      euf: [['{Corp} revive una especie extinta', 'Presentaron en sociedad un ejemplar recreado en laboratorio, con algunos «ajustes de supervivencia». Los fondos compran todo ({spct}).'],
        ['{Corp} le gana la pulseada a {rival}', 'Un acuerdo blindado sobre {prod} deja a {rival} pagando regalías diez años más. El papel vuela {pct}.']]
    },
    alimentos: {
      crash: [['Intoxicación masiva con productos de {corp}', 'Un lote contaminado de {prod} mandó a cientos al hospital en {barrio}. Trauma Team no da abasto y {corp} cae {pct}.'],
        ['Saqueos en {act}', 'Una turba vació los locales de {corp} en {barrio} tras otra suba de precios. Las imágenes dieron la vuelta al país ({spct}).']],
      bear: [['{Corp} sube precios y pierde clientes', 'La nueva tanda de aumentos de {prod} empujó a muchos barrios al mercado negro de comida ({spct}).'],
        ['Boicot vecinal contra {corp}', 'Vecinos de {barrio} armaron huertas comunitarias y dejaron de comprar en {act}. Los puntos de fidelidad del barrio, en caída libre ({spct}).']],
      bull: [['Sabor nuevo, fiebre nueva', '{Corp} lanzó una edición limitada de {prod} y las góndolas quedaron vacías. Sube {pct}.'],
        ['{Corp} abre locales en {barrio}', 'Llegan nuevas sucursales de {act}. Los vecinos tienen comida segura; la competencia, un problema ({spct}).']],
      euf: [['{Corp} arrasa en ventas', '{Rostro} anunció ventas récord de {prod}. «La gente nos ama», dijo, sin que nadie se lo preguntara ({spct}).'],
        ['{Corp} le gana a {rival} en los tribunales', 'Un fallo deja a {corp} con la propiedad definitiva de marcas que {rival} reclamaba. Vuela {pct}.']]
    },
    medios: {
      crash: [['Escándalo en {corp}: todo era armado', 'Se filtró que {prod} usa actores y decorados de cartón. Los anunciantes huyen y el papel se hunde {pct}.'],
        ['Hackeo masivo a {corp}', 'Netrunners desconocidos reemplazaron la programación nacional con propaganda anticorporativa durante cuatro horas. Nadie sabe cómo entraron ({spct}).']],
      bear: [['Cae la audiencia de {corp}', '{Prod} pierde espectadores frente a los creadores de Garden. Los anunciantes piden descuento ({spct}).'],
        ['Demanda millonaria contra {corp}', 'Un ejecutivo acusa a {corp} de editar una entrevista para hundirlo. El juicio promete rating, pero también costos ({spct}).']],
      bull: [['{Prod} rompe la audiencia', 'El último capítulo fue lo más visto de la semana en todo el país. {Corp} sube {pct}.'],
        ['{Corp} consigue la exclusiva del año', 'Una entrevista con un rostro corporativo en problemas disparó el rating y la pauta publicitaria ({spct}).']],
      euf: [['{Corp} firma contratos publicitarios récord', 'Las corpos se pelean por los cortes de {prod}. {Rostro} habla de «la edad dorada de la pantalla» ({spct}).'],
        ['{Corp} deja en ridículo a {rival}', 'Una investigación de {corp} expuso las métricas infladas de {rival}. Los anunciantes cambian de bando ({spct}).']]
    },
    energia: {
      crash: [['Explosión en {act}', 'Las instalaciones de {corp} ardieron toda la noche. El CHOOH2 sube en los surtidores y el papel cae {pct}.'],
        ['Guerra de oleoductos: {corp} pierde un yacimiento', 'Mercenarios sin bandera tomaron un campo petrolero de {corp}. Todos los dedos apuntan a {rival} ({spct}).']],
      bear: [['Crudo en baja golpea a {corp}', 'Sobra oferta y falta demanda industrial. Las ganancias de {corp} se achican ({spct}).'],
        ['Derrame tóxico de {corp}', 'Un derrame contaminó un río del interior. La multa es chica; el escándalo, no ({spct}).']],
      bull: [['{Corp} descubre reservas nuevas', 'Un yacimiento inesperado alarga la vida de la compañía. Sube {pct}.'],
        ['El CHOOH2 caro favorece a {corp}', 'Con el combustible por las nubes en los surtidores, la caja de {corp} se llena ({spct}).']],
      euf: [['{Corp} firma un acuerdo de suministro histórico', 'Un contrato a diez años para abastecer una región entera. {Rostro} brindó con champán de verdad ({spct}).'],
        ['{Corp} gana la guerra de precios a {rival}', 'Tras meses de pelea, {rival} cedió mercados clave. {Corp} vuela {pct}.']]
    },
    ciberware: {
      crash: [['Retiro masivo de {prod}', 'Fallas en implantes de {corp} provocaron episodios de ciberpsicosis en {barrio}. El Psicoescuadrón tuvo una semana larga y el papel se derrumba {pct}.'],
        ['Netwatch allana a {corp}', 'Netwatch revisó {act} buscando IA ilegales. No encontró nada, dice {corp}. Los inversores no se quedaron a averiguarlo ({spct}).']],
      bear: [['Demandas contra {corp}', 'Usuarios de {prod} denuncian dolores fantasma. Los abogados de {barrio} se frotan las manos ({spct}).'],
        ['{Corp} pierde terreno frente a {rival}', 'Los modelos nuevos de {rival} se llevan clientes en las clínicas de {barrio} ({spct}).']],
      bull: [['{Corp} presenta una colección de autor', 'La nueva tanda de {prod} se agotó en horas. Sube {pct}.'],
        ['Contrato militar para {corp}', 'Las fuerzas armadas encargaron prótesis de combate para veteranos. Patriotismo con margen ({spct}).']],
      euf: [['Fiebre de cromo: {corp} no da abasto', 'Colas en las clínicas de {barrio} para comprar {prod}. {Rostro} apareció con un brazo distinto en cada entrevista ({spct}).'],
        ['{Corp} deja atrás a {rival}', 'Las encuestas de satisfacción ponen a {corp} muy por encima de {rival}. El papel vuela {pct}.']]
    },
    medicina: {
      crash: [['Derriban un AV-4 de {corp}', 'Un AV-4 de {corp} cayó sobre {barrio}. La empresa suspende los vuelos nocturnos en zonas de combate ({spct}).'],
        ['Faltan insumos en {corp}', 'No hay medicamentos ni repuestos. Los tiempos de respuesta se estiran y los clientes protestan ({spct}).']],
      bear: [['{Corp} sube tarifas', 'Con más llamadas que nunca, {corp} actualizó la tarifa de combate. Los clientes se quejan, pero renuevan ({spct}).'],
        ['Tecnomédicos de {corp} en huelga', 'Reclaman blindaje nuevo y mejor paga. La empresa negocia contrarreloj ({spct}).']],
      bull: [['{Corp} suma suscriptores', 'La ola de violencia empuja a más gente a sacar tarjeta. Sube {pct}.'],
        ['{Corp} abre una base en {barrio}', 'Un hangar nuevo acorta los tiempos de respuesta en la zona ({spct}).']],
      euf: [['Récord de tarjetas Platino en {corp}', 'Los corpos de Charter Hill compran planes familiares completos. La dirección volvió a pedir que no la inviten a ningún evento ({spct}).'],
        ['{Corp} firma con una corpo grande', 'Un contrato de cobertura para todos los empleados de una megacorpo asegura ingresos por años ({spct}).']]
    },
    datos: {
      crash: [['Caída total de la CitiNet', 'Un ataque desde la antigua RED tumbó {act} durante treinta horas. Sin pagos, sin mensajes, sin {prod}. {Corp} se desploma {pct}.'],
        ['Filtración monstruosa en {corp}', 'Datos de millones de usuarios de {prod} aparecieron a la venta en el mercado nocturno de {barrio} ({spct}).']],
      bear: [['{Corp} pierde la pulseada en Melbourne', 'Competidores locales, con apoyo armado, sacaron a {corp} de varios barrios. La expansión se frena ({spct}).'],
        ['Multa a {corp} por espiar usuarios', 'El Consejo Municipal multó a {corp} por vender datos de {prod}. Simbólico, pero molesto ({spct}).']],
      bull: [['{Prod} suma millones de usuarios', 'El crecimiento de {prod} sorprende a los analistas. Sube {pct}.'],
        ['{Corp} gana la licitación de otra CitiNet', 'Otra ciudad contrata la red de {corp}. {Rostro} lo celebró con un videoblog de tres horas ({spct}).']],
      euf: [['{Corp} anuncia una red interurbana', 'Comunicación en vivo entre ciudades a precio popular, en competencia directa con {rival}. El mercado enloquece ({spct}).'],
        ['{Corp} supera en usuarios a {rival}', 'La migración de usuarios no para y el papel de {corp} vuela {pct}.']]
    },
    robotica: {
      crash: [['Drones de {corp} fuera de control', 'Una falla, ¿o un hackeo?, hizo que {prod} abrieran fuego contra civiles en {barrio}. Hay muertos y {corp} se hunde {pct}.'],
        ['Allanan a {corp} por vínculos con la Bratva', 'La investigación apunta a lavado de dinero. {Rostro} respondió con un meme ({spct}).']],
      bear: [['Problemas de producción en {corp}', 'La falta de componentes demora entregas de {prod}. Los clientes reclaman ({spct}).'],
        ['{Rival} acusa a {corp} de copiar diseños', 'Demanda por espionaje industrial. {Rostro} publicó fotos trucadas del CEO rival y en el directorio nadie se ríe ({spct}).']],
      bull: [['{Corp} vende {prod} para la reconstrucción', 'Contratos con el municipio para despejar escombros del centro. Sube {pct}.'],
        ['Nueva línea de drones de {corp}', 'Más baratos y fáciles de reparar. Las policías locales hacen fila ({spct}).']],
      euf: [['{Corp} gana un contrato continental', 'Flotas enteras de {prod} para la Confederación del Pacífico. {Rostro} lo festejó en una terraza con medio mercado nocturno invitado ({spct}).'],
        ['{Corp} desplaza a {rival}', 'Las pruebas de campo muestran que lo de {corp} cuesta la mitad y rinde lo mismo que lo de {rival}. Vuela {pct}.']]
    },
    investigacion: {
      crash: [['Caso fallido para {corp}', 'Una investigación de {corp} terminó con el cliente muerto y fotos comprometedoras en todos los screamsheets. Se desploma {pct}.'],
        ['Atentado contra la oficina de {corp}', 'Una bomba destruyó parte de {act}. {Rostro} salió sin un rasguño y sonriendo, como siempre. Los inversores no sonríen ({spct}).']],
      bear: [['{Corp} pierde un cliente famoso', 'Una estrella de Garden cambió de agencia tras una filtración. Mala prensa ({spct}).'],
        ['Investigan a {corp} por métodos ilegales', 'Denuncian escuchas sin orden judicial. {Corp} niega todo ({spct}).']],
      bull: [['{Corp} resuelve un caso resonante', 'Recuperaron un cibermiembro con incrustaciones de diamantes robado a una heredera. Sube {pct}.'],
        ['{Corp} desarma una red de {rival}', 'Una operación conjunta con las autoridades desmanteló una célula ligada a {rival} en {barrio} ({spct}).']],
      euf: [['El caso del año es de {corp}', 'La agencia sacó a un ejecutivo secuestrado de las garras de una megacorpo. Hay fila de clientes nuevos ({spct}).'],
        ['{Corp} humilla a {rival}', 'Una investigación de {corp} dejó al desnudo una operación secreta de {rival}. {Rostro} le guiñó el ojo a la cámara. Corran ({spct}).']]
    },
    finanzas: {
      crash: [['Agujero contable en {corp}', 'Los auditores encontraron un agujero en los balances. Los clientes retiran fondos en masa ({spct}).'],
        ['{Corp} pierde fortunas en una apuesta', 'Una posición apalancada salió muy mal. Rumores de despidos en el piso de operaciones ({spct}).']],
      bear: [['Retiros en {corp}', 'Clientes nerviosos sacan su plata. {Corp} sube comisiones para compensar ({spct}).'],
        ['Multa regulatoria para {corp}', 'Washington multó a {corp} por operar con información privilegiada ({spct}).']],
      bull: [['Comisiones récord para {corp}', 'Con el mercado activo, {corp} factura como nunca ({spct}).'],
        ['Clientes de peso para {corp}', 'Dos fortunas de Charter Hill movieron sus carteras a {corp} ({spct}).']],
      euf: [['{Corp} la vio antes que nadie', 'Una apuesta de {corp} salió perfecta. {Rostro} ya es tapa de todas las revistas ({spct}).'],
        ['{Corp} absorbe la cartera de {rival}', 'Los clientes de {rival} migran en masa ({spct}).']]
    },
    transporte: {
      crash: [['Choque múltiple con vehículos de {corp}', 'Una falla de frenos en {prod} provocó un choque en cadena en la autopista. Retiro total del modelo ({spct}).'],
        ['Huelga total en {corp}', 'Las plantas de {corp} están paradas y los repuestos no llegan ({spct}).']],
      bear: [['{Corp} retira un modelo', 'Fallas eléctricas en {prod}. Nada grave, salvo para los que iban adentro ({spct}).'],
        ['El CHOOH2 caro frena las ventas de {corp}', 'Con el combustible por las nubes, nadie cambia el auto ({spct}).']],
      bull: [['{Prod} se agota', 'El modelo nuevo de {corp} tiene lista de espera de tres meses ({spct}).'],
        ['Contrato de flota para {corp}', 'Una corpo grande renovó su flota con {corp} ({spct}).']],
      euf: [['Ventas récord para {corp}', '{Rostro} anunció la mejor temporada de la historia ({spct}).'],
        ['{Corp} le pasa por encima a {rival}', 'Los concesionarios de {rival} se vacían; los de {corp}, no dan abasto ({spct}).']]
    },
    otro: {
      crash: [['Desastre en {corp}', 'Un incidente en {act} dejó pérdidas millonarias y muchas preguntas sin respuesta ({spct}).'],
        ['El rostro de {corp}, bajo la lupa', 'Por la ley de rostros, {rostro} podría pagar en persona por los delitos de la corpo. El papel se desploma {pct}.']],
      bear: [['Mala semana para {corp}', 'Ventas flojas, un par de demandas y rumores de despidos ({spct}).'],
        ['{Corp}, bajo investigación', 'Inspectores municipales revisan las cuentas de {corp} en {barrio} ({spct}).']],
      bull: [['Buena semana para {corp}', 'Ventas firmes y un contrato nuevo en {barrio}. Sube {pct}.'],
        ['{Corp} cierra un acuerdo', 'Una alianza con un socio local amplía su negocio de {prod} ({spct}).']],
      euf: [['{Corp} sorprende al mercado', 'Resultados muy por encima de lo esperado. {Rostro} promete más ({spct}).'],
        ['{Corp} le gana a {rival}', 'Un contrato clave pasó de manos y ahora es de {corp}. Vuela {pct}.']]
    }
  };
  /* Cuando la corpo no tiene noticia propia y la arrastra el mercado */
  const MKT = {
    down: [['{Corp} acompaña la caída', 'Sin noticias propias, {corp} fue arrastrada por el {idx} y perdió {pct}.'],
      ['Nada personal: {corp} cae {pct}', 'Cuando el mercado se cae, se cae todo. {Corp} no fue la excepción.']],
    up: [['{Corp} se sube a la ola', 'Sin anuncios propios, {corp} aprovechó el buen clima del {idx}: {spct}.'],
      ['Viento de cola para {corp}', 'El mercado empujó y {corp} se dejó llevar: {spct}.']]
  };

  /* ---------------- guerra de facciones de Arasaka ---------------- */
  const FAC_WIN = {
    Kiji: ['La vieja guardia de Hanako ganó la semana: el consejo respaldó un plan de la facción Kiji para recuperar contratos en el Pacífico.',
      'Saburo felicitó en público a la facción Kiji. En Arasaka, eso vale más que cualquier balance.'],
    Taka: ['El Halcón golpeó primero: gente de Yorinobu filtró documentos internos que dejaron muy mal parada a la facción {perdedora}.',
      'Yorinobu reapareció en un video grabado en un lugar desconocido prometiendo «limpiar la casa». Los especuladores aman el caos.'],
    Hato: ['La Paloma consiguió una foto de Michiko con senadores de Washington. A ella no le gustó nada; a los inversores, sí.',
      'La Arasaka estadounidense se anotó un acuerdo con socios de la costa oeste y la facción Hato suma poder en el consejo.']
  };
  const FAC_LOSE = {
    Kiji: ['Hanako faltó a otra reunión del consejo por sus experimentos de netrunning y la vieja guardia se quedó sin voz.',
      'Un general de la vieja guardia se pasó a otra facción con medio regimiento. Kiji queda debilitada.'],
    Taka: ['Una célula de Yorinobu cayó en una redada de la facción Kiji en {barrio}. Hubo pocos sobrevivientes.',
      'Las cuentas offshore del Halcón quedaron congeladas por un juez de Tokio muy oportuno.'],
    Hato: ['Michiko volvió a declarar en N54 que no quiere saber nada con su familia. La facción Hato pierde su principal activo.',
      'Danger Girl, la empresa de la propia Michiko, expuso a un aliado de la facción Hato. Ironías de la Era del Rojo.']
  };
  const TREGUA = ['Semana de tregua entre las facciones: nadie ganó, nadie perdió, todos afilaron cuchillos.',
    'Kiji, Taka y Hato se sentaron a la misma mesa en Tokio. Nadie se levantó a mitad de la cena. Tregua, por ahora.'];

  /* ---------------- Trauma Team ---------------- */
  const TT = {
    sube_mal: [['Trauma Team sube {spct} mientras la ciudad sangra', 'Cada tiroteo en {barrio} es una tarjeta nueva. Los AV-4 no paran y la empresa factura. Así funciona el negocio.'],
      ['La violencia paga: Trauma Team {spct}', 'Con la bolsa en baja y las calles calientes, más gente compra su tarjeta. Reticente a caer, como siempre.']],
    baja: [['Ni Trauma Team se salva: {spct}', 'En un derrumbe así se vende hasta lo más sólido. Igual, cayó bastante menos que el resto de la Bolsa Militech.'],
      ['Trauma Team también cede ({spct})', 'El pánico arrastró hasta a la corpo más estable de la bolsa. Los AV-4 siguen volando; los inversores, no tanto.']],
    sube_bien: [['Trauma Team sube despacio: {spct}', 'Sin sobresaltos, como siempre. En la Era del Rojo, lo aburrido es un lujo.'],
      ['Trauma Team, firme ({spct})', 'Mientras los demás vuelan, Trauma Team sube de a poco. Ni muy muy, ni tan tan.']]
  };

  /* ---------------- cómo reaccionan las corpos según el mercado ---------------- */
  const MOV = {
    crash: ['{Corp} anunció una recompra de acciones de emergencia para frenar la sangría.',
      '{Corp} despidió al diez por ciento de su plantilla en Night City «para proteger el valor del accionista».',
      '{Corp} contrató mercenarios para custodiar {act}: no quiere que nadie aproveche su debilidad.',
      '{Corp} congeló ascensos y bonos. En los pasillos se habla de purgas.',
      '{Corp} pidió una reunión urgente con {gob} para negociar un rescate.'],
    bear: ['{Corp} recortó el presupuesto de seguridad de {act}. Más de un arreglador ya anotó la dirección.',
      '{Corp} postergó la apertura de una planta en {barrio}.',
      '{Corp} subió precios para compensar la caída de ventas.',
      '{Corp} lanzó una campaña de prensa agresiva contra {rival}.'],
    lat: ['{Corp} reorganizó su directorio sin dar explicaciones.',
      '{Corp} negocia en secreto una alianza; nadie confirma con quién.',
      '{Corp} intenta extraer a un científico de {rival}. Los equipos de extracción cotizan alto.'],
    bull: ['{Corp} abrió una oficina nueva en {barrio} y está contratando.',
      '{Corp} repartió bonos a sus ejecutivos. Los de abajo, como siempre, nada.',
      '{Corp} lanzó una oferta amistosa por una corpo local de {barrio}.'],
    euf: ['{Corp} lanzó una OPA hostil sobre una corpo local de {barrio}. Los que se resistan, bueno, ya saben.',
      '{Corp} anunció una expansión agresiva y contrata ex militares por cientos.',
      '{Corp} emite acciones nuevas para aprovechar el precio: los veteranos huelen el techo.',
      '{Corp} financia campañas en el Consejo Municipal. Nadie se sorprende.']
  };

  /* ---------------- impacto en la calle ---------------- */
  const CALLE_MOOD = {
    panico: [['Corridas en las casas de cambio de Pequeña Europa: el eurodólar corporativo se compra a cualquier precio.', 'Comprar o vender con un arreglador cuesta un escalón de precio más esta semana.'],
      ['Toque de queda informal en Charter Hill: la seguridad privada dispara primero y pregunta después.', 'Moverse por zonas corporativas de noche exige papeles o un buen soborno.']],
    malo: [['Más carteles de «se alquila» en {barrio}: las corpos achican oficinas.', 'Alquileres comerciales a la baja: buen momento para conseguir local o escondite.'],
      ['Los bares se llenan de ex empleados corporativos con ciberware de empresa y ganas de vender secretos.', 'Conseguir información de una corpo es más fácil (y más barato) esta semana.']],
    mixto: [['Ni fiesta ni funeral: los arregladores dicen que hay trabajo, pero que pagan tarde.', 'Los gigs pagan lo de siempre, pero a treinta días.'],
      ['Calma tensa en {barrio}: las pandillas esperan a ver para qué lado sopla el viento.', 'Semana tranquila para moverse, salvo que llames la atención.']],
    bueno: [['Las corpos contratan: hay fila en las oficinas de reclutamiento de {barrio}.', 'Más trabajos legales disponibles; los gigs de seguridad pagan un 10 % más.'],
      ['Los restaurantes de Marina Superior están llenos de corpos celebrando.', 'Buena semana para robos, estafas y extracciones de ejecutivos distraídos.']],
    euforia: [['Lluvia de eddies en Charter Hill: los corpos gastan como si no hubiera mañana.', 'Los clientes ricos pagan de más: +20 % en gigs de escolta y de fiesta.'],
      ['Suben los alquileres en {barrio}: llegan los corpos y se van los vecinos.', 'Desalojos y protestas: trabajo para quien quiera «convencer» a los inquilinos, o defenderlos.']]
  };
  const CALLE_SEC = {
    seguridad: { down: ['Agentes de seguridad de {corp} despedidos ofrecen sus servicios en {barrio}.', 'Contratar músculo cuesta menos esta semana.'], up: ['Más patrullas privadas de {corp} en {barrio}: menos robos, más controles.', 'Moverse armado por la zona trae problemas.'] },
    armas: { down: ['Excedentes de {corp} aparecen en el mercado nocturno de {barrio}.', 'Armas y munición un 10 % más baratas con el arreglador.'], up: ['Las armerías suben precios: la demanda de {prod} está al rojo.', 'Armas y munición un 10 % más caras.'] },
    biotec: { down: ['Cultivos enfermos: el pan de trigo de verdad desaparece de las góndolas.', 'La comida fresca sube un escalón de precio.'], up: ['Buenas cosechas: la comida fresca vuelve a los mercados de {barrio}.', 'La comida fresca baja un escalón de precio.'] },
    alimentos: { down: ['Escasez de pienso en {barrio}: colas en las tiendas Oasis y peleas en las colas.', 'Comida un escalón más cara (de Asequible a Costoso) en los barrios pobres.'], up: ['Promociones de {prod} por todos lados: la Reina del Pienso reparte muestras.', 'Comida barata; el programa Comunidad Oasis da puntos dobles.'] },
    medios: { down: ['N54 en crisis: más repeticiones y menos noticieros.', 'Difícil que los medios cubran algo: buena semana para trabajos discretos.'], up: ['{Corp} busca historias y paga por material exclusivo.', 'Un Medios puede vender una primicia por el doble.'] },
    energia: { down: ['El CHOOH2 se dispara en los surtidores tras los problemas de {corp}.', 'Combustible un 20 % más caro; los nómadas cobran más por los traslados.'], up: ['Combustible barato: los nómadas bajan tarifas.', 'Viajes y fletes un 10 % más baratos.'] },
    ciberware: { down: ['Las clínicas de {barrio} rematan {prod} de segunda mano.', 'Ciberware usado un 15 % más barato... y un poco más riesgoso.'], up: ['Furor de cromo: lista de espera en las clínicas de {barrio}.', 'Instalar ciberware demora una semana más.'] },
    medicina: { down: ['{Corp} tarda más en llegar a las zonas de combate.', 'Trauma Team llega 1d6 minutos más tarde de lo normal.'], up: ['Más AV-4 de {corp} cruzando el cielo de {barrio}.', 'Trauma Team responde más rápido esta semana.'] },
    datos: { down: ['Cortes intermitentes de la CitiNet en {barrio}.', 'Pagos y mensajes fallan: el efectivo vuelve a mandar.'], up: ['La CitiNet anda mejor que nunca.', 'Conseguir información por la red es más fácil.'] },
    robotica: { down: ['Obras paralizadas en el centro: los GRAF3 de {corp} están quietos.', 'Menos trabajo en la reconstrucción; más gente buscando changas.'], up: ['Más drones de {corp} patrullando {barrio}.', 'Más vigilancia: actuar sin ser visto es más difícil.'] },
    investigacion: { down: ['{Corp} pierde casos y los famosos contratan detectives baratos.', 'Hay trabajos de investigación para freelancers.'], up: ['Gente de {corp} husmea en {barrio}: alguien está buscando a alguien.', 'Más ojos sobre cualquier movimiento de Arasaka en la ciudad.'] },
    finanzas: { down: ['Los prestamistas de {barrio} suben las tasas.', 'Pedir prestado sale más caro.'], up: ['Crédito fácil en {barrio}: todos quieren prestarte.', 'Conseguir un préstamo es más fácil (devolverlo, no).'] },
    transporte: { down: ['Faltan repuestos para los autos de {corp}.', 'Reparar vehículos cuesta un 10 % más.'], up: ['Concesionarios de {corp} con ofertas en {barrio}.', 'Vehículos un 10 % más baratos.'] },
    otro: { down: ['Malas noticias de {corp} se sienten en {barrio}.', 'Menos trabajo en la zona.'], up: ['{Corp} contrata en {barrio}.', 'Más trabajo en la zona.'] }
  };
  const VIOLENCIA = [['La NCPD duplica patrullas en el centro y el Psicoescuadrón está en alerta: la gente desesperada hace cosas desesperadas.', 'Más encuentros con la ley esta semana.'],
    ['Movimientos de {banda} en {barrio}: la pandilla aprovecha el caos para expandirse.', 'La zona sube un escalón de peligro mientras dure.']];

  /* ---------------- ganchos para la Mano Negra ---------------- */
  const GANCHO = {
    seguridad: { down: 'Un ex agente de {corp} recién despedido vende los planos de {act}. Pide 1.000 Ed y protección.', up: '{Corp} busca freelancers para cubrir un contrato nuevo en {barrio}: 500 Ed por noche y ninguna pregunta.' },
    armas: { down: 'Un contenedor de {prod} de {corp} «se perdió» en el puerto. Quien lo encuentre primero, lo vende.', up: '{Corp} necesita escolta para un cargamento hacia la Base de NorCal. Gente de {banda} ya anda preguntando por la ruta.' },
    biotec: { down: 'Algo escapó de {act}. {Corp} paga 2.000 Ed por recuperarlo vivo... y nada si muere.', up: 'Un científico de {corp} quiere desertar con muestras de {prod}. {Rival} paga bien.' },
    alimentos: { down: 'Un camión de {prod} terminó en el mercado nocturno. {Corp} quiere la carga de vuelta y a los ladrones de ejemplo.', up: '{Corp} necesita «convencer» a un barrio que no quiere un Oasis nuevo.' },
    medios: { down: 'Un productor de {corp} paga por material escandaloso que le salve el rating.', up: '{Corp} contrata seguridad para grabar en la zona caliente.' },
    energia: { down: 'Sabotearon {act}. {Corp} paga por encontrar al culpable antes que {rival}.', up: '{Corp} busca un equipo para custodiar un oleoducto en las afueras.' },
    ciberware: { down: 'Un lote defectuoso de {prod} anda suelto por {barrio}. Hay que encontrarlo antes de que alguien entre en ciberpsicosis.', up: 'Un diseñador de {corp} quiere vender los planos de un prototipo.' },
    medicina: { down: 'Un AV-4 de {corp} cayó en {barrio}. Recuperar la caja negra y la carga médica paga 1.500 Ed.', up: '{Corp} busca escoltas para sus tecnomédicos en zonas de combate.' },
    datos: { down: 'Un servidor de {act} quedó expuesto. Netrunners de toda la ciudad huelen datos gratis.', up: '{Corp} paga para que alguien ponga a prueba la seguridad de su red nueva. Prueba o algo así.' },
    robotica: { down: 'Un dron de {corp} defectuoso se volvió autónomo en {barrio}. El municipio ofrece recompensa.', up: 'Repuestos de {corp} de contrabando desde Vladivostok: la Bratva busca transportistas.' },
    investigacion: { down: '{Corp} perdió un archivo. Alguien en {barrio} lo tiene y no sabe lo que vale.', up: '{Rostro} necesita músculo discreto para un trabajo contra Arasaka en {barrio}.' },
    otro: { down: 'Un ejecutivo de {corp} quiere desertar antes de que su división caiga. Busca equipo de extracción: 3.000 Ed.', up: '{Corp} necesita a alguien que robe los planes de expansión de {rival}.' }
  };
  const GANCHO_FAC = 'Una célula de la facción {ganadora} necesita gente sin vínculos para golpear a la facción {perdedora} en {barrio}. Paga en efectivo y en favores.';
  const GANCHO_CRASH = 'En medio del pánico, un corredor de bolsa de Charter Hill quiere que alguien «recupere» los fondos que le robaron a su clienta.';

  /* ---------------- la mesa: eventos de la partida y jugadas de los jugadores ---------------- */
  const EVT = {
    corp: {
      down: [['Último momento: golpe a {corp}', 'Algo se rompió en {act} y en Charter Hill ya lo sabe todo el mundo. {Jefe} no atiende el teléfono.'],
        ['Escándalo en {corp}: los inversores salen corriendo', 'Las imágenes de lo que pasó en {barrio} circulan por todas las screamsheets. {Corp} habla de «un incidente aislado». Nadie le cree.'],
        ['{Corp}, en llamas (literalmente, según los vecinos de {barrio})', 'Fuentes de la calle confirman que lo de {act} no fue un accidente. Alguien le tiene ganas a {corp}, y parece que tiene con qué.']],
      up: [['Último momento: {corp} pega el gran golpe', 'Lo de esta semana en {barrio} le salió redondo a {corp}. {Jefe} sonríe en todas las pantallas.'],
        ['{Corp} se queda con todo', 'Nadie sabe bien cómo, pero {corp} terminó la semana con {prod} en boca de todos y la competencia mirando de afuera.']],
      reDown: ' En la bolsa lo pagó caro: {corp} cerró {spct}, a {precio}.',
      reUp: ' La bolsa lo festejó: {corp} cerró {spct}, a {precio}.'
    },
    ex: {
      down: [['Último momento: sacudón en {bolsa}', 'Lo que pasó esta semana en {ciudad} cayó como una bomba en las pantallas. Los fondos venden primero y preguntan después.']],
      up: [['Último momento: viento a favor para {bolsa}', 'La noticia que llegó desde {ciudad} puso de buen humor a los corredores. Hasta los de Charter Hill sonríen.']],
      re: ' El {idx} cerró {spct}, en {nivel}.'
    }
  };
  const JUG = {
    up: ['Alguien anduvo hablando maravillas de {bolsa} en los bares de {barrio}, y los rumores empujaron para arriba.',
      'Un analista de N54 apareció con un auto nuevo y recomendaciones muy optimistas sobre {bolsa}. Pura casualidad, seguro.',
      'Corre la voz en {barrio}: «{bolsa} es el negocio del año». Nadie sabe quién lo dijo primero, pero todos compraron.'],
    down: ['En {barrio} corre el rumor de que {bolsa} está podrida por dentro. Nadie sabe quién lo largó, pero se vendió igual.',
      'Un periodista de screamsheet publicó una nota lapidaria sobre {bolsa}. Dicen que le pagaron bien.',
      'Alguien repartió eddies entre los corredores para que hablaran mal de {bolsa}. Funcionó.'],
    back: ['Alguien intentó mover {bolsa} con un rumor plantado en {barrio}, pero le salió al revés: el mercado hizo justo lo contrario.',
      'Un soborno mal hecho llegó a los oídos equivocados y {bolsa} reaccionó al revés de lo que alguien quería. Amateurs.'],
    hack: ['Netwatch investiga una intrusión en los servidores de {bolsa}: durante tres minutos, los números dijeron lo que alguien quería.',
      'Un fantasma pasó por la red de {bolsa} y dejó las cotizaciones torcidas. Los técnicos todavía no encuentran por dónde entró.'],
    netwatch: ['Netwatch rastreó un intento de intrusión en {bolsa} hasta un nodo de {barrio}. Dicen que ya tienen una pista.'],
    gancho: 'Netwatch sigue el rastro de quien intentó hackear {bolsa}: {nombre} tiene un agente vestido de gris siguiéndole los pasos.'
  };

  const QUIEBRA = [
    ['{Corp} se declara en quiebra', '{Jefe} firmó los papeles a la madrugada y salió por la puerta de atrás. Las acciones dejan de cotizar: los que tenían papeles de {corp} se quedaron con un lindo recuerdo.'],
    ['Se apagan las luces en {corp}', 'Los acreedores ya se reparten los muebles de {act}. Si tenías acciones de {corp}, enmarcalas: es lo único que vas a poder hacer con ellas.']
  ];
  const PJ = {
    buy: ['Un inversor misterioso se cargó {monto} en acciones de {corp}. En Charter Hill ya le dicen «la ballena».', 'Alguien entró a comprar {corp} como si supiera algo: {monto} de un saque. Los corredores tomaron nota.'],
    sell: ['Alguien se desprendió de {monto} en papeles de {corp} de una sola vez. ¿Sabe algo que nosotros no?', 'Venta grande de {corp}: {monto} salieron por la puerta. Nadie dice quién, pero todos miran.'],
    hot: ['Un saludo a {nombre}, que según nuestras fuentes la está levantando con pala: {pct} en una semana. Invitá algo, chumba.', 'Mención especial para {nombre}: {pct} en siete días. O tiene un don, o tiene un contacto. Apostamos por lo segundo.'],
    cold: ['Un abrazo a {nombre}, que esta semana perdió {pct}. El mercado da y el mercado quita.', 'Fuerza, {nombre}: {pct} en una semana. Dicen que en Heywood hay buenos fideos baratos.']
  };

  /* ---------------- cierre ---------------- */
  const OUTRO = [
    'Eso es todo por hoy. Mantené los implantes cargados, la tarjeta de Trauma Team al día y las manos lejos de las acciones que no entendés. Soy {ancla}, esto fue Bolsa al Rojo Vivo. ¡Nos vemos la semana que viene, Night City!',
    'Y así cerramos otra semana en la ciudad de los sueños (y de las pesadillas). Soy {ancla}: comprá barato, vendé caro y que nadie te deje seco en el camino. ¡Hasta la próxima, Night City!',
    'Esto fue Bolsa al Rojo Vivo. Recordá: el mercado puede seguir irracional más tiempo del que vos podés seguir vivo. Soy {ancla}. ¡Cuidate, Night City!',
    'Se terminó el tiempo, chumbas. Si ganaste, pagá una ronda. Si perdiste, también, que la vida es corta. Soy {ancla}, ¡hasta el próximo lunes!',
    'Bolsa al Rojo Vivo, por N54: la única cadena que te cuenta la verdad... la que podemos pagar. Soy {ancla}. ¡Hasta la semana que viene, Night City!'
  ];
  const AUSPICIO = [
    'Este segmento es presentado por Continental Brands. Pienso: ¡ahora con un 3 % más de pepitas!',
    'Auspicia Trauma Team International: porque en Night City, la vida es una suscripción.',
    'Auspicia Rocklin Augmentics. ¡Rock Aug! Ciberequipo para humanos, hecho por humanos.',
    'Presentado por Militech: seguridad para tu familia, calibre para tus problemas.',
    'Con el apoyo de Ziggurat: abrí tu Patch en Garden, gratis... por ahora.',
    'Auspicia Petrochem: el CHOOH2 que mueve al mundo.',
    'Presentado por Zhirafa: drones Savanna, porque la tranquilidad no se negocia.',
    'Con el apoyo de Biotechnica: la naturaleza, mejorada.',
    'Auspicia Danger Girl: ¿perdiste algo? ¿A alguien? Nosotras lo encontramos.',
    'Presentado por Network 54: no cambies de canal, no hay otro.',
    'Con el apoyo de Kiroshi Optics: mirá el mundo como lo ven los que mandan.',
    'Auspicia una empresa de seguridad japonesa que no podemos nombrar en suelo estadounidense.'
  ];

  /* ---------------- motor de texto ---------------- */
  function fill(tpl, ctx, rng) {
    let s = String(tpl).replace(/\[([^\[\]]*\|[^\[\]]*)\]/g, (m, inner) => pick(rng, inner.split('|')));
    s = s.replace(/\{(\w+)\}/g, (m, k) => {
      let v = ctx[k], cap = false;
      if (v === undefined && /^[A-ZÁÉÍÓÚ]/.test(k)) { v = ctx[k[0].toLowerCase() + k.slice(1)]; cap = true; }
      if (typeof v === 'function') v = v();
      if (v === undefined || v === null || v === '') return m === '{rival}' ? 'la competencia' : '';
      v = String(v);
      return cap ? v.charAt(0).toUpperCase() + v.slice(1) : v;
    });
    return s.replace(/\bde el\b/g, 'del').replace(/\ba el\b/g, 'al').replace(/\s+([.,;:])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  }
  const moodScore = b => ({ crash: -2, bear: -1, lat: 0, bull: 1, euf: 2 })[b] || 0;
  function moodKey(d) {
    const m = Math.round(NC.EX_IDS.reduce((a, id) => a + (d.ex[id] ? moodScore(d.ex[id].b) : 0), 0) / 2);
    return m <= -3 ? 'panico' : m <= -1 ? 'malo' : m === 0 ? 'mixto' : m <= 2 ? 'bueno' : 'euforia';
  }

  const conArt = id => (/^Bolsa/.test(NC.EXCHANGES[id].nombre) ? 'la ' : 'el ') + NC.EXCHANGES[id].nombre;
  function compose(state, d, rng) {
    const E = NC.EXCHANGES, Bn = NC.BARRIOS, Bd = NC.BANDAS;
    rng = rng || NC.makeRng(d.newsSeed);
    const F = NC.dateParts(d.date);
    const base = {
      ancla: ANCLA, analista: ANALISTA, cronista: CRONISTA,
      fecha: NC.fechaLarga(d.date), dia: F.dia + ' ' + F.n + ' de ' + F.mes, sem: d.week,
      barrio: () => pick(rng, Bn), banda: () => pick(rng, Bd)
    };
    const corpName = id => (state.corps[id] && state.corps[id].short) || id;
    const exCorps = id => Object.keys(d.corps).filter(k => state.corps[k] && state.corps[k].ex === id);
    const exCtx = id => {
      const x = d.ex[id], ids = exCorps(id).sort((a, b) => d.corps[b].r - d.corps[a].r);
      const top = ids[0], bot = ids[ids.length - 1];
      return Object.assign({}, base, {
        bolsa: 'la ' + E[id].nombre, idx: E[id].idx, ciudad: E[id].ciudad, gob: E[id].gob, lider: E[id].lider,
        pct: NC.pctAbs(x.R), spct: NC.pct(x.R), nivel: NC.num2(x.level) + ' puntos', pw: (x.pw || 0) + 1,
        top: top ? corpName(top) : E[id].lider, topPct: top ? NC.pct(d.corps[top].r) : '',
        bot: bot ? corpName(bot) : E[id].lider, botPct: bot ? NC.pct(d.corps[bot].r) : ''
      });
    };
    /* Un contexto por noticia: rival, producto, instalación y barrio quedan fijos dentro de la misma nota. */
    const corpCtx = (id, rivalId) => {
      const c = state.corps[id], o = d.corps[id];
      const rivNames = (c.riv || []).filter(k => state.corps[k]).map(corpName).concat(c.rivx || []);
      const barrio = (c.barrio && rng() < 0.5) ? c.barrio : pick(rng, Bn);
      return Object.assign({}, exCtx(c.ex), {
        corp: c.short || c.name, tk: c.tk, rostro: c.rostro || c.jefe || 'su rostro', jefe: c.jefe || c.rostro || 'la dirección', sede: c.sede || '',
        prod: (c.prod && c.prod.length) ? pick(rng, c.prod) : 'sus productos',
        act: (c.act && c.act.length) ? pick(rng, c.act) : 'sus instalaciones de ' + barrio,
        rival: rivalId && state.corps[rivalId] ? corpName(rivalId) : (rivNames.length ? pick(rng, rivNames) : 'la competencia'),
        barrio, pct: NC.pctAbs(o.r), spct: NC.pct(o.r), precio: NC.money(o.price)
      });
    };
    const T = (pair, ctx) => ({ title: fill(pair[0], ctx, rng), body: fill(pair[1], ctx, rng) });

    const mk = moodKey(d);
    const out = { mood: mk, intro: fill(pick(rng, INTRO[mk]), base, rng), items: [], street: [], hooks: [], outro: '', sponsor: '' };

    /* 0. lo que pasó en la mesa: eventos de la partida primero */
    const table = d.table || {}, evCorps = new Set();
    for (const ev of table.events || []) {
      const [kind, tid] = String(ev.target || '').split(':');
      const down = Number(ev.imp) < 0;
      if (kind === 'corp' && state.corps[tid] && d.corps[tid]) {
        const ctx = corpCtx(tid), tpl = pick(rng, EVT.corp[down ? 'down' : 'up']), c = state.corps[tid];
        const title = ev.title ? fill(ev.title, ctx, rng) : fill(tpl[0], ctx, rng);
        const body = (ev.text ? fill(ev.text, ctx, rng) : fill(tpl[1], ctx, rng)) + ' ' + fill(d.corps[tid].r < 0 ? EVT.corp.reDown : EVT.corp.reUp, ctx, rng);
        evCorps.add(tid);
        out.items.push({ k: 'evt', id: tid, tag: 'Último momento · ' + c.tk + ' ' + NC.pct(d.corps[tid].r), title, body });
      } else if (kind === 'ex' && d.ex[tid] && E[tid]) {
        const ctx = Object.assign(exCtx(tid), { bolsa: conArt(tid), ciudad: E[tid].ciudad }), tpl = pick(rng, EVT.ex[down ? 'down' : 'up']);
        out.items.push({ k: 'evt', ex: tid, tag: 'Último momento · ' + E[tid].idx, title: ev.title ? fill(ev.title, ctx, rng) : fill(tpl[0], ctx, rng),
          body: (ev.text ? fill(ev.text, ctx, rng) : fill(tpl[1], ctx, rng)) + ' ' + fill(EVT.ex.re, ctx, rng) });
      }
    }

    /* 0b. quiebras y salidas a bolsa */
    for (const k of Object.keys(d.corps)) {
      if (!d.corps[k].bust || !state.corps[k]) continue;
      evCorps.add(k);
      out.items.push(Object.assign({ k: 'bust', id: k, tag: 'Quiebra · ' + state.corps[k].tk }, T(pick(rng, QUIEBRA), corpCtx(k))));
    }
    if (d.ipo) {
      const x = (NC.IPO_POOL || []).find(z => z.id === d.ipo.id);
      if (x) out.items.push({ k: 'ipo', tag: 'Salida a bolsa · ' + x.tk, title: x.short + ' toca la campana en ' + conArt(x.ex).replace(/^el /, 'el ').replace(/^la /, 'la '),
        body: x.desc + ' Arranca a cotizar la semana que viene a ' + NC.money(d.ipo.price) + ' por acción.' });
    }

    /* 1. titulares de cada bolsa + lectura técnica (La Vela comenta una o dos bolsas por semana) */
    const ids = NC.EX_IDS.filter(id => d.ex[id] && E[id]);
    const ROUTINE = new Set(['rango', 'tend_up', 'tend_down']);
    const vela = ids.slice().sort((a, b) => ((ROUTINE.has(d.ex[a].ev) ? 0 : 1) - (ROUTINE.has(d.ex[b].ev) ? 0 : 1)) || (Math.abs(d.ex[b].R) - Math.abs(d.ex[a].R)))
      .filter((id, i) => i === 0 || (i === 1 && !ROUTINE.has(d.ex[id].ev)));
    for (const id of ids) {
      const x = d.ex[id], ctx = exCtx(id);
      const pool = (x.n === 1 ? CISNE[id] : x.n === 60 ? CRITICO[id] : (EXH[id] || EXH.AME)[x.b]) || EXH.AME[x.b];
      const it = T(pick(rng, pool), ctx);
      out.items.push(Object.assign({ k: 'ex', ex: id, tag: E[id].nombre + ' · ' + NC.BANDS[x.b].nombre + ' ' + x.int }, it));
      if (!vela.includes(id)) continue;
      let key = x.ev;
      if (key === 'rango') key = x.hint ? x.from : (x.from === 'acum' ? 'dist' : 'acum');
      const tl = TEC[key] || TEC.acum;
      out.items.push({ k: 'tec', ex: id, tag: 'La Vela · ' + E[id].idx, title: 'La lectura de ' + ANALISTA, body: fill(pick(rng, tl), ctx, rng) });
    }

    /* 2. guerra de facciones */
    const f = d.faction;
    if (f) {
      if (f.top && state.corps[f.top] && state.corps[f.bot]) {
        const w = state.corps[f.top], l = state.corps[f.bot];
        const ctx = Object.assign({}, base, { ganadora: w.fname, perdedora: l.fname });
        const body = fill(pick(rng, FAC_WIN[w.fname] || FAC_WIN.Kiji), ctx, rng) + ' ' + fill(pick(rng, FAC_LOSE[l.fname] || FAC_LOSE.Kiji), ctx, rng) +
          ' Saldo: ' + w.short + ' ' + NC.pct(d.corps[f.top].r) + ', ' + l.short + ' ' + NC.pct(d.corps[f.bot].r) + '.';
        out.items.push({ k: 'fac', tag: 'Guerra de facciones', title: 'La facción ' + w.fname + ' (' + w.fbird + ') le gana la semana a la facción ' + l.fname, body });
      } else {
        out.items.push({ k: 'fac', tag: 'Guerra de facciones', title: 'Tregua en la familia Arasaka', body: fill(pick(rng, TREGUA), base, rng) });
      }
    }

    /* 3. corpos que se movieron */
    const featured = new Set();
    const cand = Object.keys(d.corps).filter(k => state.corps[k] && state.corps[k].special !== 'trauma' && !evCorps.has(k) && !d.corps[k].bust)
      .map(k => ({ k, o: d.corps[k], c: state.corps[k] }))
      .filter(z => !z.c.faction || Math.abs(z.o.r) >= 0.08)
      .map(z => Object.assign(z, { score: Math.abs(z.o.r) + ((z.o.n <= 6 || z.o.n >= 55) ? 0.03 : 0) }))
      .sort((a, b) => b.score - a.score);
    let picked = cand.filter(z => Math.abs(z.o.r) >= 0.03 || z.o.n <= 6 || z.o.n >= 55).slice(0, 4);
    if (picked.length < 2) picked = cand.slice(0, 2);
    for (const z of picked) {
      const link = (d.links || []).find(l => l.from === z.k);
      const ctx = corpCtx(z.k, link && link.to);
      let it;
      const own = (z.o.why === 'corp' || z.o.n <= 6 || z.o.n >= 55) && z.o.b !== 'lat';
      const sameSign = (z.o.idio < 0) === (z.o.r < 0);
      if (own && sameSign) {
        const sec = SEC[z.c.sector] || SEC.otro;
        let b = z.o.b;
        if (b === 'euf' && z.o.r < 0.03) b = 'bull';      // verbos fuertes solo para movimientos fuertes
        if (b === 'crash' && z.o.r > -0.03) b = 'bear';
        it = T(pick(rng, sec[b] || SEC.otro[b]), ctx);
      } else {
        it = T(pick(rng, z.o.r < 0 ? MKT.down : MKT.up), ctx);
        if (own) it.body += z.o.r < 0 ? ' Ni su buena noticia de la semana la salvó.' : ' Y eso que tuvo una semana complicada puertas adentro.';
      }
      if (link && state.corps[link.to]) {
        const rn = corpName(link.to), rp = '';
        const ep = NC.pctAbs(link.eff);
        it.body += link.eff < 0 ? ' Del otro lado, ' + rn + ' lo sintió: el golpe le restó ' + ep + ' en la semana.' : ' ' + rn + ' aprovechó el traspié y le sacó clientes: eso le sumó ' + ep + ' en la semana.';
      }
      out.items.push(Object.assign({ k: 'corp', id: z.k, tag: z.c.tk + ' · ' + NC.pct(z.o.r) }, it));
      featured.add(z.k);
    }

    /* 4. Trauma Team */
    const ttId = Object.keys(d.corps).find(k => state.corps[k] && state.corps[k].special === 'trauma');
    if (ttId) {
      const c = state.corps[ttId], o = d.corps[ttId], X = d.ex[c.ex];
      if (X.b === 'crash' || X.b === 'bear' || o.n <= 6 || o.n >= 55 || rng() < 0.35) {
        const pool = o.r < 0 ? TT.baja : (X.b === 'crash' || X.b === 'bear') ? TT.sube_mal : TT.sube_bien;
        out.items.push(Object.assign({ k: 'tt', id: ttId, tag: c.tk + ' · ' + NC.pct(o.r) }, T(pick(rng, pool), corpCtx(ttId))));
        featured.add(ttId);
      }
    }

    /* 5. movidas corporativas */
    const movs = [];
    for (const id of ids) {
      if (movs.length >= 3) break;
      const x = d.ex[id];
      const pool = exCorps(id).filter(k => !featured.has(k) && state.corps[k].special !== 'trauma');
      const pk = pool.length ? pick(rng, pool) : null;
      if (pk) movs.push(fill(pick(rng, MOV[x.b]), corpCtx(pk), rng));
    }
    if (movs.length) out.items.push({ k: 'mov', tag: 'Movidas corporativas', title: 'Así reaccionan las corpos', body: movs.join(' ') });

    /* 5b. jugadas de los jugadores: se cuentan sin nombres */
    const jug = [], nwHooks = [];
    for (const pl of table.plays || []) {
      const r = pl.res || {}, id = pl.target;
      if (!d.ex[id] || !E[id]) continue;
      const ctx = Object.assign({}, base, { bolsa: conArt(id), nombre: pl.name || 'alguien' });
      if (r.netwatch) { jug.push(fill(pick(rng, JUG.netwatch), ctx, rng)); nwHooks.push(fill(JUG.gancho, ctx, rng)); }
      else if (!r.mod) continue;
      else if (pl.kind === 'hackear') jug.push(fill(pick(rng, JUG.hack), ctx, rng));
      else if ((r.mod > 0) !== (pl.dir !== 'down')) jug.push(fill(pick(rng, JUG.back), ctx, rng));
      else jug.push(fill(pick(rng, JUG[r.mod > 0 ? 'up' : 'down']), ctx, rng));
    }
    if (jug.length) out.items.push({ k: 'jug', tag: 'Movidas en las sombras', title: 'Alguien mueve los hilos', body: jug.slice(0, 4).join(' ') });

    /* 5c. dividendos y lo que hicieron los inversores de la mesa */
    if (NC.DIV_EVERY && d.week % NC.DIV_EVERY === 0) {
      const pay = Object.keys(d.corps).filter(k => state.corps[k] && !d.corps[k].bust && NC.divYield(state.corps[k]) > 0)
        .map(k => ({ c: state.corps[k], amt: d.corps[k].price * NC.divYield(state.corps[k]) / 4 })).sort((a, b) => b.amt / b.c.price - a.amt / a.c.price);
      if (pay.length) out.items.push({ k: 'div', tag: 'Temporada de dividendos', title: 'Las corpos reparten',
        body: 'Fin de trimestre: las corpos tranquilas pagan a sus accionistas. ' + pay.slice(0, 5).map(z => z.c.short + ' paga ' + NC.money(z.amt) + ' por acción').join('; ') + '. Lo cobran los que tengan papeles al cierre de esta semana.' });
    }
    const pj = table.pj || {}, pjs = [];
    for (const wh of (pj.whales || []).slice(0, 2)) pjs.push(fill(pick(rng, PJ[wh.side === 'V' ? 'sell' : 'buy']), Object.assign({}, base, { corp: wh.corp, monto: NC.money(wh.ed) }), rng));
    if (pj.hot) pjs.push(fill(pick(rng, PJ.hot), Object.assign({}, base, { nombre: pj.hot.name, pct: NC.pct(pj.hot.r) }), rng));
    if (pj.cold) pjs.push(fill(pick(rng, PJ.cold), Object.assign({}, base, { nombre: pj.cold.name, pct: NC.pct(pj.cold.r) }), rng));
    if (pjs.length) out.items.push({ k: 'pj', tag: 'Rumores del parqué', title: 'Los que mueven la plata', body: pjs.join(' ') });

    /* 6. impacto en la calle */
    const st = [];
    const m = pick(rng, CALLE_MOOD[mk]);
    st.push({ text: fill(m[0], base, rng), fx: fill(m[1], base, rng) });
    const usedSec = new Set();
    for (const z of picked) {
      if (st.length >= 3) break;
      const sec = z.c.sector || 'otro';
      if (usedSec.has(sec)) continue;
      usedSec.add(sec);
      const s = (CALLE_SEC[sec] || CALLE_SEC.otro)[z.o.r < 0 ? 'down' : 'up'];
      const ctx = corpCtx(z.k);
      st.push({ text: fill(s[0], ctx, rng), fx: fill(s[1], ctx, rng) });
    }
    const bs = ids.map(id => d.ex[id].b);
    if (bs.includes('crash') || bs.filter(b => b === 'bear').length >= 2) {
      const v = pick(rng, VIOLENCIA);
      st.push({ text: fill(v[0], base, rng), fx: fill(v[1], base, rng) });
    }
    out.street = st;

    /* 7. ganchos (solo Mano Negra) */
    const hooks = [];
    for (const z of picked.slice(0, 2)) {
      const g = GANCHO[z.c.sector] || GANCHO.otro;
      hooks.push(fill(g[z.o.r < 0 ? 'down' : 'up'], corpCtx(z.k), rng));
    }
    if (f && f.top && state.corps[f.top] && state.corps[f.bot]) hooks.push(fill(GANCHO_FAC, Object.assign({}, base, { ganadora: state.corps[f.top].fname, perdedora: state.corps[f.bot].fname }), rng));
    if (bs.includes('crash')) hooks.push(fill(GANCHO_CRASH, base, rng));
    out.hooks = nwHooks.concat(hooks).slice(0, 3 + nwHooks.length);

    out.outro = fill(pick(rng, OUTRO), base, rng);
    out.sponsor = pick(rng, AUSPICIO);
    return out;
  }

  /* Resumen de una línea para el historial */
  function headline(d) {
    return NC.EX_IDS.filter(id => d.ex[id]).map(id => NC.EXCHANGES[id].corto + ' ' + NC.pct(d.ex[id].R)).join(' · ');
  }

  NC.News = { compose, fill, headline, ANCLA, ANALISTA, CRONISTA, SEC, EXH, TEC };
  if (typeof module !== 'undefined' && module.exports) module.exports = NC.News;
})(typeof globalThis !== 'undefined' ? globalThis : this);
