import PracticeAreaFirmDirectory from "../components/PracticeAreaFirmDirectory";
import PracticeAreaStructuredData from "../components/PracticeAreaStructuredData";
import LeadCaptureForm from "../components/LeadCaptureForm";
import type { PracticeAreaPageData } from "../data/practiceAreaPages";

type Topic = "immigration" | "car" | "criminal" | "family" | "employment";

const spanishPaths: Record<Topic, string> = {
  immigration: "/es/abogados-de-inmigracion-el-paso/",
  car: "/es/abogados-de-accidentes-de-auto-el-paso/",
  criminal: "/es/abogados-de-defensa-penal-el-paso/",
  family: "/es/abogados-de-derecho-familiar-el-paso/",
  employment: "/es/abogados-de-derecho-laboral-el-paso/"
};
const config = {
  immigration: {
    path: "/el-paso-immigration-lawyers", shortTitle: "Immigration", practiceArea: "Immigration",
    english: "/el-paso-immigration-lawyers/", heading: "Abogados de inmigración en El Paso, Texas",
    intro: "Compare abogados y despachos que atienden asuntos de inmigración. Explore sus perfiles, experiencia y opciones de contacto antes de solicitar una consulta.",
    context: "En una comunidad fronteriza como El Paso, las familias y empresas pueden enfrentar trámites ante USCIS, consulados y tribunales de inmigración. Cada caso requiere una evaluación individual de elegibilidad, plazos y documentación.",
    services: ["Peticiones familiares y residencia permanente", "Ciudadanía y naturalización", "Visas y procesamiento consular", "Defensa en procedimientos de deportación", "Perdones migratorios y ajuste de estatus"],
    questions: [
      ["¿Cuánto cuesta contratar a un abogado de inmigración?", "Los honorarios dependen del trámite y de los servicios necesarios. Pregunte por el costo de la consulta, los honorarios legales, los gastos adicionales y las condiciones del acuerdo de representación."],
      ["¿Qué documentos debo llevar a una consulta de inmigración?", "Prepare los documentos migratorios, avisos oficiales, fechas importantes y antecedentes relevantes que tenga disponibles. Pregunte al abogado cómo compartir información confidencial de forma segura."],
      ["¿Cómo elegir un abogado de inmigración?", "Compare experiencia con el trámite específico, comunicación, honorarios y disponibilidad de atención en español. Pregunte quién llevará su caso y qué servicios incluye la consulta."],
      ["¿Puede un abogado ayudar con una residencia permanente?", "Un abogado puede revisar las vías de elegibilidad, preparar solicitudes y explicar posibles obstáculos. La aprobación depende de las circunstancias y de las autoridades correspondientes."],
      ["¿Qué hago si recibí una notificación de audiencia?", "Revise la fecha y el lugar de la audiencia y busque orientación legal cuanto antes. Los plazos y las consecuencias dependen del documento y de su situación."],
    ],
  },
  employment: {
    path: "/el-paso-employment-lawyers",
    shortTitle: "Employment Law",
    practiceArea: "Employment Law",
    english: "/el-paso-employment-lawyers/",
    heading: "Abogados de derecho laboral en El Paso, Texas",
    intro: "Conozca sus derechos laborales y compare abogados en El Paso para asuntos de salarios no pagados, comisiones, horas extras, discriminación, despido injustificado y represalias en el trabajo.",
    context: "Los trabajadores de El Paso pueden enfrentar problemas relacionados con su remuneración, condiciones de empleo y trato en el lugar de trabajo. Las protecciones legales dependen del tipo de empleo, los hechos, la cobertura de las leyes aplicables y los plazos correspondientes.",
    services: [
      "Salarios y comisiones no pagados",
      "Horas extras y disputas salariales",
      "Discriminación y acoso en el trabajo",
      "Despido presuntamente ilegal",
      "Represalias laborales",
      "Contratos y acuerdos de separación laboral"
    ],
    questions: [
      ["¿Qué hago si mi empleador no me paga?", "Conserve sus registros de trabajo, comprobantes de pago y acuerdos de remuneración. Consulte los procedimientos de reclamo salarial de Texas y solicite orientación legal si corresponde."],
      ["¿Tengo derecho al pago de horas extras?", "La respuesta depende de su clasificación laboral, cobertura legal y horas trabajadas. El Departamento de Trabajo ofrece información sobre los requisitos federales."],
      ["¿Puedo reclamar comisiones no pagadas?", "Las condiciones del acuerdo de remuneración y la legislación aplicable pueden determinar sus opciones. Conserve los registros que esté autorizado a poseer."],
      ["¿Dónde puedo denunciar discriminación laboral?", "La Comisión para la Igualdad de Oportunidades en el Empleo y las autoridades estatales ofrecen información sobre sus procedimientos. La cobertura y los plazos dependen del caso."],
      ["¿Todo despido injusto es ilegal?", "No necesariamente. Un abogado puede evaluar si la terminación pudo infringir alguna protección legal o contractual."],
      ["¿Puedo consultar con un abogado en español?", "Confirme directamente si el despacho ofrece servicios en español o interpretación, y pregunte por sus honorarios y experiencia en el asunto."]
    ],
  },
  family: {
    path: "/el-paso-family-lawyers",
    shortTitle: "Family Law",
    practiceArea: "Family Law",
    english: "/el-paso-family-lawyers/",
    heading: "Abogados de derecho familiar en El Paso, Texas",
    intro: "Conozca sus opciones legales y compare abogados de derecho familiar en El Paso para asuntos de divorcio, custodia de hijos, manutención, adopción y modificaciones de órdenes judiciales.",
    context: "Las familias de El Paso pueden enfrentar situaciones complejas relacionadas con la separación, los hijos, las finanzas y los cambios de residencia. Las familias con vínculos a Fort Bliss, Ciudad Juárez y otras jurisdicciones pueden tener preguntas adicionales que requieren una evaluación individual.",
    services: [
      "Divorcio y división de bienes",
      "Custodia de hijos y tiempo de convivencia",
      "Manutención de hijos",
      "Modificación y cumplimiento de órdenes judiciales",
      "Paternidad y adopción",
      "Órdenes de protección",
      "Derecho familiar para familias militares"
    ],
    questions: [
      ["¿Cuánto cuesta contratar un abogado de familia?", "Los honorarios dependen del asunto y de los servicios contratados. Pregunte por la consulta, los honorarios, los gastos judiciales y las condiciones del acuerdo de representación."],
      ["¿Cómo se determina la custodia de los hijos en Texas?", "El interés superior del menor es la consideración principal en las decisiones de custodia y convivencia. Cada situación requiere una evaluación de sus circunstancias."],
      ["¿Se puede modificar una orden de manutención o custodia?", "Existen procedimientos para solicitar modificaciones cuando se cumplen los requisitos legales. Un abogado puede revisar la orden vigente y los cambios relevantes."],
      ["¿Qué documentos debo preparar para una consulta?", "Reúna las órdenes judiciales, los avisos del tribunal, los registros financieros pertinentes, las fechas importantes y una lista de preguntas."],
      ["¿Qué pasa si mi familia tiene vínculos con México?", "La residencia, los viajes internacionales y las órdenes de otras jurisdicciones pueden generar preguntas adicionales. Consulte a un abogado con experiencia pertinente."],
      ["¿Puedo recibir atención legal en español?", "Confirme directamente con el despacho si ofrece servicios en español o interpretación y cómo le explicarán los documentos legales."]
    ],
  },
  criminal: {
    path: "/el-paso-criminal-defense-lawyers",
    shortTitle: "Criminal Defense",
    practiceArea: "Criminal Defense",
    english: "/el-paso-criminal-defense-lawyers/",
    heading: "Abogados de defensa penal en El Paso, Texas",
    intro: "Si enfrenta una investigación, una detención o cargos penales en El Paso, conozca sus opciones legales y compare abogados de defensa penal. Explore los perfiles de los despachos participantes y confirme si ofrecen atención en español.",
    context: "Un asunto penal puede afectar a una persona, su familia, su empleo y su situación migratoria. Las decisiones dependen de los cargos, las circunstancias y el tribunal correspondiente. Esta página ofrece información general para ayudarle a preparar una consulta legal.",
    services: [
      "Detenciones y cargos penales",
      "Conducir en estado de ebriedad (DWI)",
      "Delitos menores y delitos graves",
      "Acusaciones relacionadas con drogas",
      "Casos de agresión y violencia familiar",
      "Procedimientos penales estatales y federales",
      "Incumplimiento de condiciones de libertad supervisada"
    ],
    questions: [
      ["¿Cuánto cuesta un abogado de defensa penal?", "Los honorarios dependen de la complejidad del asunto y de los servicios incluidos. Solicite una explicación por escrito de los honorarios, gastos y condiciones de representación."],
      ["¿Qué hago si recibo una citación?", "Conserve el documento, revise las fechas e instrucciones y consulte a un abogado cuanto antes. Confirme la información con el tribunal correspondiente."],
      ["¿Puedo solicitar un abogado de oficio?", "Si no puede pagar un abogado, pregunte al tribunal sobre el procedimiento para solicitar representación designada por el tribunal. La elegibilidad requiere una evaluación."],
      ["¿Puedo consultar a un abogado en español?", "Pregunte si el despacho ofrece atención en español o servicios de interpretación y cómo se comunicará con usted durante el proceso."],
      ["¿Un caso penal puede afectar mi situación migratoria?", "Las consecuencias pueden depender de su situación migratoria y del asunto penal. Consulte a abogados con experiencia pertinente antes de tomar decisiones importantes."]
    ],
  },
  car: {
    path: "/el-paso-car-accident-lawyers", shortTitle: "Car Accident", practiceArea: "car-accidents",
    english: "/el-paso-car-accident-lawyers/", heading: "Abogados de accidentes de auto en El Paso, Texas",
    intro: "¿Tuvo un choque en El Paso? Conozca sus opciones, aprenda a reunir documentación y compare abogados de accidentes de auto que atienden reclamaciones por lesiones y disputas con aseguradoras. Revise los perfiles, la experiencia y las opciones de contacto de los despachos participantes.",
    context: "Un accidente automovilístico puede afectar su salud, su trabajo y sus finanzas. Esta página ofrece información en español para ayudarle a preparar sus próximos pasos, organizar sus preguntas y entender cuándo puede ser útil una consulta legal. La responsabilidad y las opciones de recuperación dependen de los hechos, las pólizas y las leyes aplicables.",
    services: ["Choques con lesiones y gastos médicos", "Reclamaciones y disputas con aseguradoras", "Accidentes con conductores sin seguro", "Choques por alcance e intersecciones", "Accidentes con responsabilidad disputada"],
    questions: [
      ["¿Cuánto cobra un abogado de accidentes de auto?", "Los honorarios varían según el despacho y el caso. Pregunte si ofrece un acuerdo de honorarios contingentes, cómo se calculan los honorarios y quién paga los gastos relacionados con la reclamación."],
      ["¿Qué debo llevar a una consulta después de un choque?", "Reúna los informes del accidente, fotografías, documentos médicos, información del seguro y comprobantes de gastos o ingresos perdidos que tenga disponibles."],
      ["¿Qué debo hacer después de un accidente?", "Busque atención médica cuando sea necesaria, reporte el choque cuando corresponda y conserve fotos, información de testigos, informes y documentos del seguro."],
      ["¿Qué pasa si el otro conductor no tiene seguro?", "Las opciones dependen de la cobertura disponible y de las circunstancias. Un abogado puede revisar pólizas y posibles fuentes de recuperación."],
      ["¿Cuándo conviene consultar a un abogado?", "Considere una consulta cuando hay lesiones importantes, desacuerdo sobre la culpa, problemas con el seguro o pruebas que podrían perderse."],
      ["¿Qué hago si la aseguradora rechaza mi reclamación?", "Pida la explicación por escrito, conserve la correspondencia y reúna los documentos relacionados con la decisión. Puede consultar los recursos del Departamento de Seguros de Texas y preguntar a un abogado qué opciones se ajustan a su caso."],
      ["¿Puedo solicitar ayuda si no hablo inglés?", "Pregunte directamente al despacho si puede atenderle en español o si dispone de intérprete. Antes de contratar, confirme cómo se comunicará con usted y en qué idioma recibirá los documentos importantes."],
      ["¿Qué debo preguntar antes de contratar a un abogado de accidentes?", "Pregunte quién llevará su caso, qué experiencia tiene con situaciones similares, cómo se calculan los honorarios y gastos, qué documentos necesita y cómo recibirá información sobre el progreso del asunto."],
    ],
  },
} as const;

const employmentEducation = [
  {
    heading: "Salarios y comisiones no pagados en El Paso",
    text: "Si existen diferencias entre la remuneración acordada y lo que recibió, organice sus comprobantes salariales, registros de horarios y acuerdos de comisiones. La Comisión de la Fuerza Laboral de Texas ofrece procedimientos para determinados reclamos salariales."
  },
  {
    heading: "Horas extras y clasificación laboral",
    text: "La legislación federal establece requisitos de remuneración para trabajadores cubiertos y no exentos. Las funciones laborales, la forma de pago y la clasificación pueden ser relevantes. Conserve sus registros de horas y consulte los recursos oficiales."
  },
  {
    heading: "Discriminación y acoso en el lugar de trabajo",
    text: "La discriminación relacionada con características protegidas puede plantear cuestiones legales. Documente los hechos, las fechas y las comunicaciones que esté autorizado a conservar. Los requisitos de cobertura y presentación de cargos varían según las circunstancias."
  },
  {
    heading: "Despido injustificado y acuerdos laborales",
    text: "Un despido puede plantear preguntas sobre discriminación, represalias, contratos o derechos protegidos. Conserve los avisos de terminación y las propuestas de separación. Consulte a un abogado si necesita entender las condiciones de un documento antes de firmarlo."
  },
  {
    heading: "Represalias por ejercer derechos laborales",
    text: "Algunas leyes protegen a los trabajadores frente a represalias por determinadas actividades protegidas. Organice una cronología de las comunicaciones y decisiones laborales relevantes. Un abogado puede ayudarle a evaluar las protecciones aplicables."
  },
  {
    heading: "Preparación para una consulta de derecho laboral",
    text: "Prepare sus preguntas, acuerdos de trabajo, comprobantes de remuneración y fechas importantes. No comparta contraseñas, documentos de terceros ni datos privados en formularios públicos. Consulte oportunamente los procedimientos aplicables porque pueden existir plazos estrictos."
  }
] as const;

const employmentOfficialResources = [
  ["Comisión de la Fuerza Laboral de Texas: reclamos salariales (en inglés)", "https://www.twc.texas.gov/programs/wage-and-hour/texas-payday-law"],
  ["Formulario de reclamo salarial de Texas en español", "https://www.twc.texas.gov/sites/default/files/fdcm/docs/wh-1s-wage-claim-spanish-twc.pdf"],
  ["Departamento de Trabajo de Estados Unidos: normas laborales en español", "https://www.dol.gov/agencies/whd/compliance-assistance/handy-reference-guide-flsa/espanol"],
  ["EEOC: derechos de empleados y solicitantes de empleo en español", "https://www.eeoc.gov/es/empleados-y-solicitantes-de-empleo"],
  ["EEOC: presentación de cargos de discriminación en español", "https://www.eeoc.gov/es/presentacion-de-cargos-de-discriminacion-con-la-eeoc"]
] as const;

const employmentRelatedGuides = [
  ["Información sobre salarios no pagados en El Paso", "/guides/unpaid-wages-el-paso-texas/"],
  ["Abogados de salarios y horas laborales", "/el-paso-wage-hour-lawyers/"],
  ["Abogados de horas extras", "/el-paso-overtime-pay-disputes-lawyers/"],
  ["Abogados de discriminación laboral", "/el-paso-workplace-discrimination-lawyers/"],
  ["Abogados de despido injustificado", "/el-paso-wrongful-termination-lawyers/"],
  ["Abogados de represalias laborales", "/el-paso-retaliation-lawyers/"]
] as const;

const familyEducation = [
  {
    heading: "Divorcio y separación en El Paso",
    text: "Un divorcio puede involucrar bienes, deudas, responsabilidades familiares y decisiones sobre los hijos. Organice los documentos relacionados con el matrimonio, las finanzas y las obligaciones existentes. Un abogado puede explicar los requisitos y las opciones que correspondan a su situación."
  },
  {
    heading: "Custodia de hijos y convivencia familiar",
    text: "En Texas, los asuntos de custodia pueden incluir los derechos y deberes de los padres, los horarios de convivencia y las decisiones relacionadas con los hijos. El interés superior del menor es fundamental. Revise cuidadosamente los términos de cualquier orden existente."
  },
  {
    heading: "Manutención de hijos en Texas",
    text: "Las obligaciones de manutención pueden depender de los ingresos, las circunstancias familiares y las órdenes judiciales. La Procuraduría General de Texas ofrece información y servicios relacionados con la manutención infantil."
  },
  {
    heading: "Modificación y cumplimiento de órdenes judiciales",
    text: "Los cambios de empleo, residencia o necesidades familiares pueden generar preguntas sobre una orden vigente. Conserve copias de las órdenes y registros pertinentes. Consulte a un abogado antes de tomar decisiones que puedan afectar sus obligaciones legales."
  },
  {
    heading: "Familias militares y asuntos transfronterizos",
    text: "Las familias vinculadas a Fort Bliss, Nuevo México y Ciudad Juárez pueden enfrentar preguntas sobre residencia, viajes, despliegues y jurisdicción. Un abogado puede evaluar la interacción de las normas y órdenes aplicables."
  },
  {
    heading: "Seguridad familiar y preparación para una consulta",
    text: "Si existe peligro inmediato, llame al 911. Para asuntos de violencia familiar, consulte recursos especializados y opciones de protección. Prepare sus preguntas y documentos para una consulta privada, sin compartir información confidencial ni datos de menores en formularios públicos."
  }
] as const;

const familyOfficialResources = [
  ["Procuraduría General de Texas: manutención de hijos en español", "https://www.texasattorneygeneral.gov/es/manutencion-ninos"],
  ["Condado de El Paso: oficina de relaciones familiares (en inglés)", "https://www.epcounty.com/212/Domestic-Relations"],
  ["TexasLawHelp: información sobre divorcio en español", "https://es.texaslawhelp.org/article/divorce-in-texas"],
  ["Código de Familia de Texas: capítulo 153 (en inglés)", "https://statutes.capitol.texas.gov/?artSec=153.252&chapter=FA.153&code=FA&tab=1"]
] as const;

const familyRelatedGuides = [
  ["Preparación para una consulta de derecho familiar", "/guides/prepare-first-family-law-consultation-el-paso/"],
  ["Información sobre custodia de hijos en Texas", "/guides/texas-child-custody-conservatorship-basics/"],
  ["Información sobre divorcio en Texas", "/guides/how-to-file-for-divorce-texas-el-paso/"],
  ["Modificación de custodia y manutención", "/guides/how-to-modify-child-custody-child-support-texas-el-paso/"],
  ["Abogados de divorcio", "/el-paso-divorce-lawyers/"],
  ["Abogados de custodia de hijos", "/el-paso-child-custody-lawyers/"],
  ["Abogados de manutención infantil", "/el-paso-child-support-lawyers/"],
  ["Órdenes de protección", "/el-paso-protective-order-lawyers/"]
] as const;

const criminalEducation = [
  {
    heading: "Qué hacer después de una detención en El Paso",
    text: "Conserve los documentos relacionados con la detención, las condiciones de liberación y las fechas de comparecencia. Solicite orientación de un abogado de defensa penal antes de tomar decisiones sobre su caso."
  },
  {
    heading: "Cargos penales y procedimientos judiciales",
    text: "Los procedimientos pueden variar según los cargos y si el asunto corresponde a un tribunal estatal o federal. Un abogado puede explicar las acusaciones, los documentos judiciales y las posibles opciones de defensa."
  },
  {
    heading: "Acusaciones de DWI en Texas",
    text: "Una acusación de DWI puede plantear asuntos penales y relacionados con la licencia de conducir. Organice los avisos y documentos recibidos y consulte oportunamente a un abogado con experiencia pertinente."
  },
  {
    heading: "Opciones de representación legal",
    text: "Compare abogados particulares y consulte los recursos oficiales del condado si existen dificultades económicas. El tribunal determina la elegibilidad para representación designada."
  },
  {
    heading: "Preparación para una consulta de defensa penal",
    text: "Prepare una cronología, los documentos judiciales disponibles, las fechas importantes y sus preguntas. No publique detalles confidenciales del caso en redes sociales ni los incluya en formularios públicos."
  }
] as const;

const criminalOfficialResources = [
  ["Defensoría Pública del Condado de El Paso (en inglés)", "https://epcounty.com/235/Public-Defender"],
  ["Información sobre representación designada (en inglés)", "https://epcounty.com/858/About-Us"],
  ["State Bar of Texas: servicio de referencia de abogados en español", "https://www.texasbar.com/Content/NavigationMenu/ForThePublic/InformacinenEspaol/ElServiciodeReferenciaparaAsesoriaLegalLRIS/default.htm"]
] as const;

const criminalRelatedGuides = [
  ["Cómo elegir un abogado de defensa penal", "/guides/how-to-choose-a-criminal-defense-lawyer-el-paso/"],
  ["Qué hacer después de una detención", "/guides/what-to-do-after-arrest-el-paso/"],
  ["Abogados de DWI en El Paso", "/el-paso-dwi-lawyers/"],
  ["Defensa penal federal", "/el-paso-federal-criminal-defense-lawyers/"]
] as const;

const carEducation = [
  {
    heading: "Qué hacer después de un accidente de auto en El Paso",
    paragraphs: [
      "Priorice la seguridad. Si hay personas lesionadas, una emergencia o peligro inmediato, llame al 911 y siga las instrucciones de los servicios de emergencia. Busque atención médica cuando la necesite.",
      "Cuando sea seguro, registre la ubicación del choque, los datos de los vehículos y conductores, la información del seguro y los contactos de posibles testigos. Anote el número de incidente si se lo proporciona un agente. Evite exponerse al tránsito para tomar fotografías.",
      "Notifique a su aseguradora y conserve el número de reclamación. Organice las fotografías, la correspondencia, los presupuestos de reparación y los documentos de atención médica. No publique documentos privados ni información personal de otras personas en redes sociales.",
    ],
  },
  {
    heading: "Accidentes de carro en El Paso y la región fronteriza",
    paragraphs: [
      "Un choque de carro en la I-10, Loop 375, Montana Avenue, Mesa Street o Zaragoza Road puede involucrar distintas agencias y aseguradoras. Anote la ubicación exacta, el sentido de circulación y la intersección o salida cercana, cuando conozca estos datos.",
      "Si el accidente ocurrió cerca de Nuevo México o durante un viaje relacionado con Ciudad Juárez, confirme el lugar del choque y la agencia que realizó la investigación. Las leyes, los informes y las coberturas aplicables pueden variar según las circunstancias.",
      "Si necesita ayuda en español con una reclamación, el Departamento de Seguros de Texas ofrece orientación sobre seguros de auto y procedimientos de quejas. Una consulta legal puede ayudarle a comprender sus opciones individuales.",
    ],
  },
  {
    heading: "Cómo obtener el reporte de un accidente en El Paso",
    paragraphs: [
      "Identifique qué agencia investigó el choque: puede ser la policía municipal, una agencia del condado u otra autoridad, según el lugar de los hechos. Anote la fecha, la ubicación y el número de reporte si lo tiene.",
      "El Departamento de Transporte de Texas (TxDOT) ofrece un sistema oficial para solicitar informes policiales de accidentes. La disponibilidad y el acceso dependen del informe y de los requisitos aplicables. Un reporte puede ser útil, pero por sí solo no garantiza una determinación de responsabilidad.",
    ],
  },
  {
    heading: "Reclamaciones de seguros, lesiones y daños",
    paragraphs: [
      "Guarde por separado los documentos de reparación del vehículo, los gastos relacionados con las lesiones y los comprobantes de ausencias laborales o ingresos perdidos. Mantenga un registro de llamadas, correos y propuestas de la aseguradora.",
      "Si existe desacuerdo sobre la responsabilidad, solicite que le expliquen por escrito las razones de una reducción o negativa de pago. Si el otro conductor huyó o no tiene seguro suficiente, revise con su aseguradora o un abogado las coberturas que podrían corresponder a su situación.",
      "Antes de aceptar una propuesta de indemnización o firmar un documento que no comprenda, pida una explicación de sus términos y considere una revisión legal. La compensación no está garantizada y cada situación merece una evaluación individual.",
    ],
  },
  {
    heading: "Cómo elegir un abogado de accidentes automovilísticos",
    paragraphs: [
      "Compare la experiencia pertinente al tipo de choque, las lesiones y las disputas que enfrenta. Por ejemplo, un choque por alcance, una colisión en una intersección o un accidente con un vehículo comercial pueden plantear preguntas diferentes.",
      "Confirme el idioma de atención, quién estará a cargo de su asunto, qué servicios comprende el acuerdo y cómo se calculan los honorarios y gastos. Pregunte cómo se conservarán los documentos y cómo recibirá actualizaciones.",
      "Prepare una cronología breve de lo ocurrido y una lista de preguntas. No es necesario compartir archivos médicos, identificaciones ni información confidencial en un formulario público para comenzar a explorar sus opciones.",
    ],
  },
] as const;

const carRelatedGuides = [
  { label: "Estadísticas de accidentes de tránsito en El Paso", path: "/guides/el-paso-traffic-crash-statistics/" },
  { label: "Información sobre plazos para reclamaciones por accidentes en Texas", path: "/guides/texas-car-accident-statute-of-limitations/" },
  { label: "Qué hacer después de un accidente de auto", path: "/guides/what-to-do-after-car-accident-el-paso/" },
  { label: "Cómo obtener un reporte de accidente en Texas", path: "/guides/how-to-get-texas-crash-report-el-paso/" },
  { label: "Accidentes con conductores sin seguro", path: "/guides/uninsured-driver-accident-texas/" },
  { label: "Cómo elegir un abogado en El Paso", path: "/guides/how-to-choose-a-lawyer-el-paso/" },
] as const;

const carOfficialResources = [
  { label: "Departamento de Seguros de Texas: preguntas frecuentes sobre seguros de auto (en español)", path: "https://www.tdi.texas.gov/consumer/auto-insurance-faq-sp.html" },
  { label: "Departamento de Seguros de Texas: ayuda con una queja de seguros (en español)", path: "https://www.tdi.texas.gov/consumer/get-help-with-an-insurance-complaint-sp.html" },
  { label: "Departamento de Seguros de Texas: qué hacer después de un choque (en español)", path: "https://www.tdi.texas.gov/tips/spanish/what-to-do-after-a-wreck-sp.html" },
  { label: "Departamento de Seguros de Texas: cómo tratar con el seguro del otro conductor (en español)", path: "https://www.tdi.texas.gov/tips/spanish/how-to-deal-with-the-other-drivers-insurance-sp.html" },
  { label: "TxDOT: informes de accidentes y requisitos de acceso (en inglés)", path: "https://www.txdot.gov/data-maps/crash-reports-records.html" },
] as const;

const immigrationEducation = [
  {
    "heading": "Residencia permanente y peticiones familiares",
    "text": "Reúna sus documentos y antecedentes migratorios. La elegibilidad y el procedimiento dependen de su situación individual. Consulte los requisitos oficiales de USCIS y sus opciones con un abogado."
  },
  {
    "heading": "Ciudadanía y naturalización",
    "text": "Revise los requisitos oficiales de naturalización y prepare sus documentos de residencia, historial de viajes y otros antecedentes pertinentes. Un abogado puede ayudarle a identificar posibles dificultades."
  },
  {
    "heading": "Audiencias y procedimientos de deportación",
    "text": "Conserve las notificaciones oficiales y revise las fechas e instrucciones. El sistema de EOIR ofrece información sobre determinados casos, pero no sustituye las notificaciones del tribunal. Busque orientación legal cuanto antes."
  },
  {
    "heading": "Cómo elegir ayuda legal y evitar estafas",
    "text": "Confirme las credenciales de quien ofrece servicios legales. En Estados Unidos, un notario público no está autorizado para ejercer la abogacía solo por ser notario. Desconfíe de promesas de aprobación garantizada."
  },
  {
    "heading": "Cómo preparar una consulta de inmigración",
    "text": "Organice sus avisos oficiales, fechas importantes y preguntas. Confirme si el despacho ofrece atención en español. No comparta identificaciones, contraseñas ni documentos confidenciales en formularios públicos."
  }
] as const;

const immigrationOfficialResources = [
  [
    "USCIS: residencia permanente",
    "https://www.uscis.gov/es/tarjeta-verde"
  ],
  [
    "USCIS: ciudadanía y naturalización",
    "https://www.uscis.gov/es/ciudadania/ciudadania-por-naturalizacion"
  ],
  [
    "USCIS: encontrar servicios legales",
    "https://www.uscis.gov/es/encuentre-servicios-legales"
  ],
  [
    "USCIS: evitar estafas de inmigración",
    "https://www.uscis.gov/es/eviteestafas"
  ],
  [
    "USCIS: centro de contacto",
    "https://www.uscis.gov/es/centrocontacto"
  ],
  [
    "EOIR: información de casos",
    "https://acis.eoir.justice.gov/es/caseinformation/"
  ]
] as const;

const immigrationRelatedGuides = [
  [
    "Cómo elegir un abogado de inmigración",
    "/guides/how-to-choose-an-immigration-lawyer-el-paso/"
  ],
  [
    "Residencia permanente",
    "/el-paso-green-card-lawyers/"
  ],
  [
    "Ciudadanía",
    "/el-paso-citizenship-lawyers/"
  ],
  [
    "Visas",
    "/el-paso-visa-lawyers/"
  ],
  [
    "Defensa en procedimientos de deportación",
    "/el-paso-deportation-defense-lawyers/"
  ]
] as const;

export default function SpanishLegalPage({ topic }: { topic: Topic }) {
  const data = config[topic];
  const directoryPage: PracticeAreaPageData = {
    path: data.path, shortTitle: data.shortTitle, title: data.heading,
    description: data.intro, metaDescription: data.intro, heroText: data.intro,
    topics: [data.practiceArea], overview: [], whenToHire: [], localContent: [], faqs: [], relatedPages: [],
  };
  return (
    <main lang="es" style={{ minHeight: "100vh", background: "#0f172a", color: "#f8fafc", padding: "32px 20px", fontFamily: "Arial, sans-serif" }}>
      <PracticeAreaStructuredData path={spanishPaths[topic]} name={data.heading} language="es-US" />
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <nav aria-label="Idioma" style={{ textAlign: "right", marginBottom: 32 }}>
          <a href={data.english} style={{ color: "#fbbf24", fontWeight: 700 }}>English</a>
          <span aria-hidden="true" style={{ margin: "0 12px" }}>|</span>
          <span aria-current="page">Español</span>
        </nav>
        <p style={{ color: "#fbbf24", fontWeight: 700 }}>El Paso's Best Lawyers · Información y recursos legales</p>
        <h1 style={{ color: "#fbbf24", fontSize: "clamp(2rem, 5vw, 3.4rem)", lineHeight: 1.15 }}>{data.heading}</h1>
        <p style={{ fontSize: 20, lineHeight: 1.7 }}>{data.intro}</p>
        <p style={{ lineHeight: 1.7, color: "#cbd5e1" }}>{data.context}</p>

        <div className="mt-8 flex flex-wrap gap-4">
          <a
            href="#despachos-es"
            className="rounded-xl bg-amber-400 px-6 py-3 font-bold text-slate-950 hover:bg-amber-300"
          >
            Comparar abogados
          </a>

          <a
            href="#consulta-es"
            className="rounded-xl border border-amber-400 px-6 py-3 font-semibold text-amber-400 hover:bg-amber-400 hover:text-slate-950"
          >
            Solicitar una consulta
          </a>
        </div>

        <p className="mt-4 text-sm leading-6 text-slate-300">
          El Paso&apos;s Best Lawyers es un directorio legal,
          no un despacho de abogados. Confirme directamente
          si el abogado ofrece atención en español.
        </p>
        <section style={{ margin: "44px 0" }}>
          <h2 style={{ fontSize: 29 }}>Asuntos legales frecuentes</h2>
          <ul style={{ lineHeight: 2, paddingLeft: 25 }}>{data.services.map(item => <li key={item}>{item}</li>)}</ul>
        </section>
        {topic === "car" && (
          <>
            <section aria-labelledby="pasos-accidente-es" className="my-11 space-y-7">
              <h2 id="pasos-accidente-es" className="text-3xl font-bold">Información para personas afectadas por un choque</h2>
              {carEducation.map(({ heading, paragraphs }) => (
                <div key={heading} className="rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-7">
                  <h3 className="mb-4 text-xl font-bold text-amber-300">{heading}</h3>
                  <div className="space-y-4 leading-7 text-slate-200">
                    {paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
                  </div>
                </div>
              ))}
            </section>
            <section aria-labelledby="recursos-accidente-es" className="my-11">
              <h2 id="recursos-accidente-es" className="text-3xl font-bold">Guías y recursos para accidentes en El Paso</h2>
              <p className="mt-3 leading-7 text-slate-300">Las guías de EPBL que aparecen a continuación están disponibles en inglés. Los recursos oficiales del seguro incluyen información en español.</p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {carRelatedGuides.map(guide => (
                  <li key={guide.path}>
                    <a href={guide.path} className="block h-full rounded-xl border border-slate-700 p-4 font-semibold text-amber-300 hover:border-amber-400">
                      {guide.label} <span className="block text-sm font-normal text-slate-300">(en inglés)</span>
                    </a>
                  </li>
                ))}
              </ul>
              <h3 className="mt-7 text-xl font-bold">Fuentes oficiales</h3>
              <ul className="mt-3 space-y-3">
                {carOfficialResources.map(resource => (
                  <li key={resource.path}>
                    <a href={resource.path} target="_blank" rel="noopener noreferrer" className="font-semibold text-amber-300 underline underline-offset-4">{resource.label}</a>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
        {topic === "immigration" && (
          <>
            <section id="inmigracion-educacion-es" className="my-11 space-y-7">
              <h2 className="text-3xl font-bold">
                Información de inmigración para la comunidad de El Paso
              </h2>
              {immigrationEducation.map(item => (
                <div key={item.heading} className="rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-7">
                  <h3 className="mb-4 text-xl font-bold text-amber-300">{item.heading}</h3>
                  <p className="leading-7 text-slate-200">{item.text}</p>
                </div>
              ))}
            </section>
            <section id="inmigracion-recursos-es" className="my-11">
              <h2 className="text-3xl font-bold">
                Recursos oficiales de inmigración en español
              </h2>
              <ul className="mt-5 space-y-3">
                {immigrationOfficialResources.map(([label,path]) => (
                  <li key={path}>
                    <a href={path} target="_blank" rel="noopener noreferrer" className="font-semibold text-amber-300 underline">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
              <h3 className="mt-8 text-xl font-bold">Información legal adicional de EPBL</h3>
              <p className="mt-3 text-slate-300">Los siguientes recursos están disponibles en inglés.</p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {immigrationRelatedGuides.map(([label,path]) => (
                  <li key={path}>
                    <a href={path} className="block rounded-xl border border-slate-700 p-4 font-semibold text-amber-300 hover:border-amber-400">
                      {label} (en inglés)
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
        {topic === "employment" && (
          <>
            <section id="derecho-laboral-educacion-es" className="my-11 space-y-7">
              <h2 className="text-3xl font-bold">
                Información de derecho laboral para la comunidad de El Paso
              </h2>
              {employmentEducation.map(item => (
                <div key={item.heading} className="rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-7">
                  <h3 className="mb-4 text-xl font-bold text-amber-300">{item.heading}</h3>
                  <p className="leading-7 text-slate-200">{item.text}</p>
                </div>
              ))}
            </section>
            <section id="derecho-laboral-recursos-es" className="my-11">
              <h2 className="text-3xl font-bold">Recursos oficiales y de orientación sobre derecho laboral</h2>
              <ul className="mt-5 space-y-3">
                {employmentOfficialResources.map(([label,path]) => (
                  <li key={path}>
                    <a href={path} target="_blank" rel="noopener noreferrer" className="font-semibold text-amber-300 underline">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
              <h3 className="mt-8 text-xl font-bold">Información legal adicional de EPBL</h3>
              <p className="mt-3 text-slate-300">Los siguientes recursos están disponibles en inglés.</p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {employmentRelatedGuides.map(([label,path]) => (
                  <li key={path}>
                    <a href={path} className="block rounded-xl border border-slate-700 p-4 font-semibold text-amber-300 hover:border-amber-400">
                      {label} (en inglés)
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
        {topic === "family" && (
          <>
            <section id="derecho-familiar-educacion-es" className="my-11 space-y-7">
              <h2 className="text-3xl font-bold">
                Información de derecho familiar para la comunidad de El Paso
              </h2>
              {familyEducation.map(item => (
                <div key={item.heading} className="rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-7">
                  <h3 className="mb-4 text-xl font-bold text-amber-300">{item.heading}</h3>
                  <p className="leading-7 text-slate-200">{item.text}</p>
                </div>
              ))}
            </section>
            <section id="derecho-familiar-recursos-es" className="my-11">
              <h2 className="text-3xl font-bold">Recursos oficiales y de orientación sobre derecho familiar</h2>
              <ul className="mt-5 space-y-3">
                {familyOfficialResources.map(([label,path]) => (
                  <li key={path}>
                    <a href={path} target="_blank" rel="noopener noreferrer" className="font-semibold text-amber-300 underline">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
              <h3 className="mt-8 text-xl font-bold">Información legal adicional de EPBL</h3>
              <p className="mt-3 text-slate-300">Los siguientes recursos están disponibles en inglés.</p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {familyRelatedGuides.map(([label,path]) => (
                  <li key={path}>
                    <a href={path} className="block rounded-xl border border-slate-700 p-4 font-semibold text-amber-300 hover:border-amber-400">
                      {label} (en inglés)
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
        {topic === "criminal" && (
          <>
            <section id="defensa-penal-educacion-es" className="my-11 space-y-7">
              <h2 className="text-3xl font-bold">
                Información de defensa penal para la comunidad de El Paso
              </h2>
              {criminalEducation.map(item => (
                <div key={item.heading} className="rounded-2xl border border-slate-700 bg-slate-900 p-5 sm:p-7">
                  <h3 className="mb-4 text-xl font-bold text-amber-300">{item.heading}</h3>
                  <p className="leading-7 text-slate-200">{item.text}</p>
                </div>
              ))}
            </section>
            <section id="defensa-penal-recursos-es" className="my-11">
              <h2 className="text-3xl font-bold">Recursos oficiales de defensa penal</h2>
              <ul className="mt-5 space-y-3">
                {criminalOfficialResources.map(([label,path]) => (
                  <li key={path}>
                    <a href={path} target="_blank" rel="noopener noreferrer" className="font-semibold text-amber-300 underline">
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
              <h3 className="mt-8 text-xl font-bold">Información legal adicional de EPBL</h3>
              <p className="mt-3 text-slate-300">Los siguientes recursos están disponibles en inglés.</p>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {criminalRelatedGuides.map(([label,path]) => (
                  <li key={path}>
                    <a href={path} className="block rounded-xl border border-slate-700 p-4 font-semibold text-amber-300 hover:border-amber-400">
                      {label} (en inglés)
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
        <section id="despachos-es" className="scroll-mt-24" style={{ margin: "44px 0" }}>
          <h2 style={{ fontSize: 29 }}>Compare despachos de abogados en El Paso</h2>
          <p style={{ color: "#cbd5e1" }}>Los perfiles y las categorías de los despachos pueden contener información en inglés. Confirme directamente si ofrecen atención en español.</p>
          <PracticeAreaFirmDirectory page={directoryPage} locale="es" />
        </section>
        <section style={{ margin: "44px 0" }}>
          <h2 style={{ fontSize: 29 }}>Preguntas frecuentes</h2>
          {data.questions.map(([question, answer]) => <div key={question} style={{ marginBottom: 24 }}><h3 style={{ fontSize: 21 }}>{question}</h3><p style={{ lineHeight: 1.7 }}>{answer}</p></div>)}
        </section>
        <section id="consulta-es" className="scroll-mt-24" style={{ margin: "44px 0" }}>
          <h2 style={{ fontSize: 29 }}>Solicite información sobre una consulta</h2>
          <p style={{ lineHeight: 1.7 }}>Describa su situación sin incluir información confidencial. Usted decide si comparte su solicitud con despachos participantes elegibles o si la envía únicamente a El Paso&apos;s Best Lawyers. Enviar el formulario no crea una relación abogado-cliente ni garantiza una consulta o representación legal.</p>
          <LeadCaptureForm practiceArea={data.practiceArea} title="Solicitar una consulta" description="Comparta información básica sobre su asunto legal. El formulario está disponible en español." phoneOptional locale="es" />
        </section>
        <p style={{ fontSize: 14, color: "#cbd5e1" }}>La información de esta página es general y no constituye asesoría legal. No se garantizan resultados.</p>
        <a href="/" style={{ color: "#fbbf24" }}>Volver al inicio</a>
      </div>
    </main>
  );
}
