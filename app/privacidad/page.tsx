import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeftIcon, MailIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

const contactEmail = "contactme@felipetodev.com"

export const metadata: Metadata = {
  title: "Política de privacidad",
  description:
    "Cómo The Coffee Index recopila, usa y protege datos personales en su directorio de cafeterías.",
  alternates: {
    canonical: "/privacidad",
  },
}

const sections = [
  {
    title: "1. Responsable",
    body: [
      "The Coffee Index es un directorio de cafeterías en Chile. Para temas relacionados con privacidad, datos personales o solicitudes de eliminación, puedes escribir a contactme@felipetodev.com.",
    ],
  },
  {
    title: "2. Datos que podemos recopilar",
    body: [
      "Cuando usas la plataforma, podemos recopilar datos de cuenta como nombre, correo, identificadores de sesión y organización, entregados a través de nuestro proveedor de autenticación.",
      "Si envías o reclamas una cafetería, podemos guardar información del local, datos de contacto, mensajes, enlaces, fotos, horarios, eventos y el historial necesario para revisar o administrar la solicitud.",
      "También podemos registrar actividad técnica básica, como fecha de acceso, acciones realizadas, errores del servidor, preferencias, favoritos, reseñas, comentarios y datos necesarios para prevenir abuso o mantener la seguridad.",
    ],
  },
  {
    title: "3. Para qué usamos los datos",
    body: [
      "Usamos los datos para operar el directorio, mostrar cafeterías publicadas, gestionar cuentas, validar reclamos de locales, revisar envíos, publicar eventos, moderar contenido y mantener la seguridad de la plataforma.",
      "También podemos usar información agregada o no identificable para entender qué funciones se usan, mejorar la calidad del catálogo y priorizar mejoras del producto.",
    ],
  },
  {
    title: "4. Servicios de terceros",
    body: [
      "Usamos proveedores para autenticación, base de datos, almacenamiento, hosting, mapas, analítica operativa o notificaciones internas. Estos servicios procesan datos solo en la medida necesaria para entregar sus funciones.",
      "Actualmente la arquitectura considera Clerk para autenticación y organizaciones, Supabase para base de datos y almacenamiento, y servicios de hosting o mensajería para operar el producto.",
    ],
  },
  {
    title: "5. Qué datos son públicos",
    body: [
      "Las fichas publicadas de cafeterías, fotos aprobadas, eventos publicados, reseñas visibles y comentarios aprobados pueden ser públicos dentro del sitio.",
      "No publicamos intencionalmente claves privadas, tokens, datos sensibles de autenticación, correos personales no destinados a contacto público, teléfonos privados ni información interna de revisión.",
    ],
  },
  {
    title: "6. Conservación y eliminación",
    body: [
      "Conservamos los datos mientras sean necesarios para operar la plataforma, mantener registros de seguridad, cumplir obligaciones razonables o sostener el historial de administración de cafeterías.",
      "Puedes solicitar acceso, corrección o eliminación de datos personales escribiendo a contactme@felipetodev.com. Evaluaremos la solicitud considerando la identidad del solicitante, el tipo de dato y las necesidades legítimas de operación o seguridad.",
    ],
  },
  {
    title: "7. Seguridad",
    body: [
      "Aplicamos controles técnicos y organizacionales razonables para proteger la información, incluyendo autenticación, permisos por workspace, políticas de acceso a base de datos y separación entre datos públicos y administrativos.",
      "Ningún sistema es completamente infalible. Si detectas una vulnerabilidad o exposición accidental de datos, por favor repórtala al correo de contacto.",
    ],
  },
  {
    title: "8. Menores de edad",
    body: [
      "The Coffee Index no está dirigido a menores de edad ni busca recopilar datos de niños. Si crees que recibimos información de un menor sin autorización, contáctanos para revisarlo.",
    ],
  },
  {
    title: "9. Cambios",
    body: [
      "Podemos actualizar esta política cuando cambie el producto, la infraestructura o nuestras prácticas de tratamiento de datos. La versión publicada en esta página será la vigente.",
    ],
  },
]

export default function PrivacyPage() {
  return (
    <main className="min-h-svh bg-background">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-8 border-b pb-8">
          <Button
            className="w-fit"
            variant="ghost"
            nativeButton={false}
            render={<Link href="/" />}
          >
            <ArrowLeftIcon />
            Volver al índice
          </Button>

          <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                The Coffee Index
              </p>
              <h1 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">
                Política de privacidad
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
                Explicamos qué datos podemos recopilar, para qué los usamos,
                cuándo se hacen públicos y cómo puedes contactarnos para ejercer
                tus derechos.
              </p>
            </div>
            <div className="rounded-lg border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              Vigente desde 1 de junio de 2026
            </div>
          </div>
        </header>

        <div className="grid gap-8 md:grid-cols-[13rem_1fr]">
          <aside className="hidden text-sm text-muted-foreground md:block">
            <div className="sticky top-6 space-y-2">
              <p className="font-medium text-foreground">En simple</p>
              <p>
                Recopilamos lo necesario para operar el directorio, administrar
                cafeterías, revisar contenido y proteger la plataforma.
              </p>
            </div>
          </aside>

          <article className="space-y-8">
            {sections.map((section) => (
              <section key={section.title} className="space-y-3">
                <h2 className="text-xl font-medium tracking-tight">
                  {section.title}
                </h2>
                {section.body.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-sm leading-7 text-muted-foreground"
                  >
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}

            <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
              <p className="text-muted-foreground">
                Para solicitudes sobre tus datos personales, escríbenos.
              </p>
              <Button
                className="w-fit"
                nativeButton={false}
                render={<a href={`mailto:${contactEmail}`} />}
                variant="outline"
              >
                <MailIcon />
                Contactar
              </Button>
            </div>
          </article>
        </div>
      </div>
    </main>
  )
}
