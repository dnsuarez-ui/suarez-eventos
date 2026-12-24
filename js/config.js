/* ==========================================================================
   Configuración del hero.
   - Para agregar, sacar o reordenar fotos: editar el array `slides`.
     `image` es el nombre base en assets/hero/ (sin tamaño ni extensión):
     las versiones se generan con `bash tools/fotos-hero.sh`.
   - Si cambiás la PRIMERA slide, actualizá también el <picture> y los textos
     iniciales en index.html (se cargan desde el HTML para que aparezcan rápido).
   - Todos los tiempos están en milisegundos.
   ========================================================================== */

window.HERO_CONFIG = {
  slides: [
    {
      image: "assets/hero/hero-1-bodas",
      word: "Bodas",
      text: "Cada detalle importa cuando se trata de celebrar un momento único. Nosotros hacemos que todo esté a la altura.",
      alt: "Novios sonriendo en el altar de una boda, ella apoyada en el hombro de él, con invitados y flores bajo una carpa iluminada."
    },
    {
      image: "assets/hero/hero-2-convenciones",
      word: "Convenciones",
      text: "Tecnología y producción para comunicar ideas, conectar personas y hacer que cada mensaje llegue.",
      alt: "Orador aplaudiendo en un escenario frente a una pantalla LED gigante con el texto «Muchas gracias»."
    },
    {
      image: "assets/hero/hero-3-lanzamientos",
      word: "Lanzamientos",
      text: "Creamos puestas en escena que generan impacto y ponen cada novedad en primer plano.",
      alt: "Frente de un auto nuevo iluminado con luces violetas en un lanzamiento, con una pantalla LED de fondo."
    },
    {
      image: "assets/hero/hero-4-celebraciones",
      word: "Celebraciones",
      text: "La música, las luces y la energía justa para convertir cualquier ocasión en una gran fiesta.",
      alt: "Pista llena de invitados bailando bajo una carpa con bolas espejadas, humo y luz turquesa de fondo."
    },
    {
      image: "assets/hero/hero-5-fiestas",
      word: "Fiestas",
      text: "Cada generación tiene su manera de celebrar. Nosotros ponemos todo para hacerla inolvidable.",
      alt: "Fiesta de quince con lluvia de papelitos, haces de luz y la cumpleañera entrando a la pista rodeada de amigos."
    },
    {
      image: "assets/hero/hero-6-experiencias",
      word: "Experiencias",
      text: "Nos ocupamos de cada detalle para que todos disfruten el momento y se lleven grandes recuerdos.",
      alt: "Foto grupal de invitados festejando con pelucas y sombreros bajo un techo de guirnaldas de luces."
    },
    {
      image: "assets/hero/hero-7-shows",
      word: "Shows",
      text: "Sonido, iluminación y puesta en escena para que la música sea la verdadera protagonista.",
      alt: "Dos DJs con anteojos de sol bailando detrás de una consola Pioneer DJ."
    }
  ],

  /* Las versiones de cada foto (1280/1920/2560 y el recorte vertical "-m")
     las elige el <picture> de index.html; hero.js usa la misma para el resto. */

  /* Tiempos del slideshow (ms) */
  timing: {
    visible: 1760,       /* foto completamente visible, entre transiciones */
    transition: 960,     /* efecto Encendido */
    zoom: 0.04           /* acercamiento lento de cada foto a lo largo de su vida (4%) */
  },

  /* Textos, como fracción de la transición (0 = empieza, 1 = termina) */
  text: {
    out: [0, 0.4],       /* palabra y frase bajan juntas, mientras la foto se apaga */
    dim: 0.1,            /* opacidad a la que bajan (no desaparecen, como la foto) */
    word: [0.5, 1],      /* las letras se encienden; la última termina justo en el final */
    phrase: [0.7, 1],    /* la frase entra con un fundido del bloque */
    letter: 250          /* ms que tarda cada letra en encenderse (y su destello) */
  },

  /* Intro (ms): logo centrado mientras carga; se apaga y el hero se enciende desde negro */
  intro: {
    minVisible: 900,     /* tiempo mínimo con el logo centrado */
    fontTimeout: 3000,   /* si las tipografías no llegan, se sigue igual */
    logoOut: 600,        /* el logo centrado se apaga */
    overlap: 100,        /* la foto empieza a encenderse un poco antes de que el logo termine */
    ignite: 1400,        /* encendido de la primera foto desde negro */
    stagger: 80          /* escalonado de logo del header, nav y #EventMakers */
  },

  /* Con prefers-reduced-motion: sin shader, sin letras ni acercamiento; fundido
     simple, con el mismo ritmo que el modo normal */
  reducedMotion: {
    visible: 1760,
    transition: 960
  },

  /* Render */
  maxDpr: 2              /* tope de densidad de píxeles del canvas */
};
