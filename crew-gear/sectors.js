const sectors = {
  construction: {
    title: ['Construction', 'Construcción'],
    job: ['Trenching crew · 6 workers', 'Cuadrilla de zanjas · 6 personas'],
    pitch: ['Check glove and vest counts by size before placing an order.', 'Revisa las tallas de la cuadrilla y pide solo lo que falta.'],
    items: [
      ['gloves','Work gloves','Guantes de trabajo','L',4,2,14,'Mesa Supply'],
      ['vest','Safety vest','Chaleco reflejante','XL',2,1,22,'Summit Workwear'],
      ['gloves','Work gloves','Guantes de trabajo','M',2,3,14,'Mesa Supply'],
      ['vest','Safety vest','Chaleco reflejante','L',4,6,22,'Summit Workwear'],
      ['hat','Hard hat','Casco de seguridad','',6,6,32,'Mesa Supply'],
      ['eyes','Safety glasses','Lentes de seguridad','',6,8,9,'Mesa Supply']
    ],
    assets: [
      {art:'radio',en:'Two-way radio',mx:'Radio portátil',id:'RD-07',out:true,due:-1},
      {art:'drill',en:'Cordless drill',mx:'Taladro inalámbrico',id:'DR-14',out:false},
      {art:'truck',en:'Service truck',mx:'Camioneta de servicio',id:'TR-02',out:true,due:0},
      {art:'tools',en:'Rotary laser',mx:'Nivel láser',id:'LS-08',repair:true,out:false}
    ],
    training: [
      {en:'First aid',mx:'Primeros auxilios',id:'04',expires:-3},
      {en:'Excavator operation',mx:'Operación de excavadora',id:'02',expires:12},
      {en:'Trench safety',mx:'Seguridad en zanjas',id:'06',expires:38},
      {en:'Equipment inspection',mx:'Inspección de equipo',id:'01',expires:113}
    ]
  },
  hospital: {
    title: ['Hospitals', 'Hospitales'],
    job: ['Lobby cleaning · 4 staff', 'Limpieza de vestíbulos · 4 personas'],
    pitch: ['Restock cleaning carts and track floor equipment returns.', 'Resurte los carros de limpieza y revisa las devoluciones de equipo para pisos.'],
    items: [
      ['mop','Mop head','Repuesto de trapeador','',8,6,12,'Juniper Janitorial'],
      ['towel','Microfiber cloth','Paño de microfibra','',24,20,3,'Canyon Textile Co.'],
      ['box','Trash liner roll','Rollo de bolsas para basura','',4,5,9,'Juniper Janitorial'],
      ['bottle','Spray bottle','Atomizador','',4,4,5,'Juniper Janitorial'],
      ['box','Paper towel case','Caja de toallas de papel','',2,3,35,'Canyon Textile Co.'],
      ['mop','Dust mop','Mopa para polvo','',4,4,24,'Juniper Janitorial']
    ],
    assets: [
      {art:'wheel',en:'Floor buffer',mx:'Pulidora de pisos',id:'FB-03',out:true,due:-1},
      {art:'cart',en:'Cleaning cart',mx:'Carro de limpieza',id:'CC-08',out:false},
      {art:'radio',en:'Facilities radio',mx:'Radio de mantenimiento',id:'FR-11',out:true,due:0},
      {art:'cart',en:'Carpet cleaner',mx:'Lavadora de alfombras',id:'CP-05',repair:true,out:false}
    ],
    training: [
      {en:'Supply counts',mx:'Conteo de insumos',id:'03',expires:-4},
      {en:'Floor care',mx:'Cuidado de pisos',id:'01',expires:16},
      {en:'Work order system',mx:'Sistema de órdenes de trabajo',id:'04',expires:53},
      {en:'Shift handoff',mx:'Entrega de turno',id:'02',expires:92}
    ]
  },
  schools: {
    title: ['Schools', 'Escuelas'],
    job: ['Campus IT · 4 technicians', 'Soporte técnico · 4 personas'],
    pitch: ['Check for missing chargers and headsets across 12 classroom kits.', 'Revisa si faltan cargadores o audífonos en los 12 kits para aulas.'],
    items: [
      ['plug','USB-C charger','Cargador USB-C','',12,10,32,'Orchard Devices'],
      ['headphones','Headset with mic','Audífonos con micrófono','',12,9,21,'Bellgrove Audio'],
      ['laptop','Laptop','Laptop','',12,12,430,'Orchard Devices'],
      ['cable','HDMI cable','Cable HDMI','',12,14,9,'Bellgrove Audio'],
      ['plug','USB-C hub','Concentrador USB-C','',12,12,28,'Orchard Devices'],
      ['box','Carrying case','Estuche de transporte','',12,13,19,'Orchard Devices']
    ],
    assets: [
      {art:'cart',en:'Charging cart',mx:'Carro de carga',id:'CH-02',out:true,due:-1},
      {art:'laptop',en:'Loaner laptop',mx:'Laptop de préstamo',id:'LT-21',out:false},
      {art:'speaker',en:'Portable speaker',mx:'Bocina portátil',id:'SP-06',out:true,due:0},
      {art:'print',en:'Label printer',mx:'Impresora de etiquetas',id:'LP-04',repair:true,out:false}
    ],
    training: [
      {en:'Device checkout',mx:'Préstamo de dispositivos',id:'02',expires:-6},
      {en:'Classroom audio',mx:'Audio en el aula',id:'04',expires:9},
      {en:'Laptop setup',mx:'Configuración de laptops',id:'01',expires:47},
      {en:'Asset tagging',mx:'Etiquetado de equipo',id:'03',expires:130}
    ]
  },
  hotels: {
    title: ['Hotels', 'Hoteles'],
    job: ['Housekeeping · 5 attendants', 'Limpieza de habitaciones · 5 personas'],
    pitch: ['Check linen and toiletry stocks for five housekeeping carts.', 'Revisa si hay suficientes blancos y artículos de baño para surtir cinco carros.'],
    items: [
      ['towel','Bath towel','Toalla de baño','',40,37,11,'Willow Room Linens'],
      ['bottle','Shampoo refill','Repuesto de champú','',10,8,16,'Larkspur Amenities'],
      ['towel','Pillowcase','Funda de almohada','',40,48,4,'Willow Room Linens'],
      ['towel','Queen sheet','Sábana queen','',20,20,19,'Willow Room Linens'],
      ['towel','Bath mat','Tapete de baño','',20,22,8,'Willow Room Linens'],
      ['box','Bar of soap','Jabón en barra','',20,24,1,'Larkspur Amenities']
    ],
    assets: [
      {art:'cart',en:'Linen cart',mx:'Carro de blancos',id:'LC-12',out:true,due:-1},
      {art:'radio',en:'Housekeeping radio',mx:'Radio de ama de llaves',id:'HK-04',out:false},
      {art:'cart',en:'Rollaway bed',mx:'Cama plegable',id:'RB-06',out:true,due:0},
      {art:'plug',en:'Garment steamer',mx:'Vaporizador de ropa',id:'GS-02',repair:true,out:false}
    ],
    training: [
      {en:'Linen inventory',mx:'Inventario de blancos',id:'05',expires:-2},
      {en:'Room inspection',mx:'Revisión de habitaciones',id:'03',expires:21},
      {en:'Lost and found',mx:'Objetos olvidados',id:'02',expires:65},
      {en:'Cart restocking',mx:'Resurtido de carros',id:'01',expires:106}
    ]
  },
  fleet: {
    title: ['Fleet maintenance', 'Mantenimiento de flotillas'],
    job: ['Service shop · 4 mechanics', 'Taller · 4 mecánicos'],
    pitch: ['Check parts for six vans and track shared shop tools.', 'Revisa las refacciones para seis camionetas y ubica las herramientas compartidas.'],
    items: [
      ['filter','Oil filter','Filtro de aceite','',6,4,13,'Copperline Parts'],
      ['filter','Cabin air filter','Filtro de cabina','',6,5,24,'Pine Bend Auto'],
      ['bottle','Motor oil jug','Garrafa de aceite de motor','',6,8,31,'Copperline Parts'],
      ['box','Wiper blade set','Juego de limpiaparabrisas','',3,3,29,'Pine Bend Auto'],
      ['bottle','Washer fluid jug','Garrafa de líquido limpiaparabrisas','',3,5,6,'Pine Bend Auto'],
      ['towel','Shop towel roll','Rollo de toallas para taller','',2,4,5,'Copperline Parts']
    ],
    assets: [
      {art:'tools',en:'Torque wrench',mx:'Torquímetro',id:'TW-09',out:true,due:-1},
      {art:'laptop',en:'Diagnostic scanner',mx:'Escáner automotriz',id:'DS-03',out:false},
      {art:'truck',en:'Parts pickup',mx:'Camioneta de refacciones',id:'PU-05',out:true,due:0},
      {art:'wheel',en:'Wheel balancer',mx:'Balanceadora de ruedas',id:'WB-01',repair:true,out:false}
    ],
    training: [
      {en:'Parts catalog',mx:'Catálogo de refacciones',id:'02',expires:-5},
      {en:'Diagnostic software',mx:'Software de diagnóstico',id:'01',expires:18},
      {en:'Service records',mx:'Historial de servicios',id:'04',expires:76},
      {en:'Tool checkout',mx:'Préstamo de herramientas',id:'03',expires:118}
    ]
  },
  events: {
    title: ['Events', 'Eventos'],
    job: ['AV crew · 6 technicians', 'Equipo audiovisual · 6 técnicos'],
    pitch: ['Check cabling for three stages and track equipment returns after the show.', 'Revisa si hay cables para tres escenarios y controla las devoluciones al terminar el evento.'],
    items: [
      ['cable','XLR cable','Cable XLR','',12,9,18,'Vista Stage Supply'],
      ['mic','Mic stand','Pedestal para micrófono','',6,5,39,'Marigold Audio'],
      ['mic','Wired microphone','Micrófono alámbrico','',6,7,85,'Marigold Audio'],
      ['speaker','Stage monitor','Monitor de escenario','',6,6,290,'Marigold Audio'],
      ['plug','Power strip','Multicontacto','',6,8,22,'Vista Stage Supply'],
      ['box','Gaffer tape roll','Rollo de cinta gaffer','',3,4,17,'Vista Stage Supply']
    ],
    assets: [
      {art:'mic',en:'Wireless microphone',mx:'Micrófono inalámbrico',id:'WM-08',out:true,due:-1},
      {art:'headphones',en:'Monitor headphones',mx:'Audífonos de monitoreo',id:'HP-12',out:false},
      {art:'laptop',en:'Playback laptop',mx:'Laptop de reproducción',id:'AV-03',out:true,due:0},
      {art:'speaker',en:'Powered speaker',mx:'Bocina activa',id:'PA-14',repair:true,out:false}
    ],
    training: [
      {en:'Stage layout',mx:'Distribución del escenario',id:'03',expires:-7},
      {en:'Audio mixing',mx:'Mezcla de audio',id:'02',expires:11},
      {en:'Show playback',mx:'Reproducción de pistas',id:'05',expires:49},
      {en:'Equipment returns',mx:'Devolución de equipo',id:'01',expires:124}
    ]
  }
};
