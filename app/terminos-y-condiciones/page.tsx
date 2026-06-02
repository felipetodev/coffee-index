import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeftIcon, MailIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

const contactEmail = "contactme@felipetodev.com"

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description:
    "Términos básicos de uso de The Coffee Index, directorio de cafeterías en Chile.",
  alternates: {
    canonical: "/terminos-y-condiciones",
  },
}

const sections = [
  {
    title: "1. Qué es The Coffee Index",
    body: [
      "The Coffee Index es una guía y directorio de cafeterías, barras, tostadores y espacios relacionados con la cultura del café en Chile.",
      "Publicamos información como nombres de locales, ubicaciones, horarios, enlaces, fotografías, eventos, reseñas, favoritos y señales de verificación cuando corresponda.",
    ],
  },
  {
    title: "2. Uso de la información",
    body: [
      "Hacemos esfuerzos razonables por mantener la información actualizada, pero los datos de cada cafetería pueden cambiar sin aviso. Antes de visitar un local, recomendamos confirmar horarios, disponibilidad, precios y condiciones directamente con la cafetería.",
      "El contenido del sitio se entrega con fines informativos. No garantizamos que una ficha, reseña, foto, evento o enlace esté libre de errores.",
    ],
  },
  {
    title: "3. Cuentas, locales y colaboraciones",
    body: [
      "Al crear una cuenta, enviar un local, reclamar una cafetería o administrar un espacio, debes entregar información verdadera, actualizada y contar con autorización para actuar en nombre del local cuando corresponda.",
      "Podemos revisar, aprobar, rechazar, editar, ocultar o eliminar contenido enviado si incumple estos términos, contiene información falsa, afecta a terceros o no calza con el propósito del directorio.",
    ],
  },
  {
    title: "4. Contenido enviado por usuarios",
    body: [
      "Si subes textos, fotos, datos de contacto, eventos o reseñas, confirmas que tienes derecho a compartirlos y nos autorizas a mostrarlos dentro de The Coffee Index y canales asociados al proyecto.",
      "No debes subir contenido ofensivo, discriminatorio, engañoso, ilegal, con datos personales de terceros sin autorización o que infrinja derechos de autor, marcas u otros derechos.",
    ],
  },
  {
    title: "5. Verificación de cafeterías",
    body: [
      "Una insignia de verificación indica que una cafetería o workspace pasó por un proceso de revisión o reclamo dentro de la plataforma. No constituye una certificación sanitaria, comercial, legal o de calidad.",
      "Podemos retirar una verificación si detectamos uso indebido, información desactualizada o pérdida de autorización para administrar el local.",
    ],
  },
  {
    title: "6. Disponibilidad del servicio",
    body: [
      "Podemos modificar, suspender o descontinuar partes del sitio, filtros, fichas, formularios, eventos o funcionalidades sin previo aviso.",
      "No somos responsables por interrupciones, pérdidas de datos, errores técnicos o daños derivados del uso o imposibilidad de uso del servicio, dentro de lo permitido por la ley aplicable.",
    ],
  },
  {
    title: "7. Cambios y contacto",
    body: [
      "Podemos actualizar estos términos para reflejar cambios del producto, obligaciones legales o ajustes operativos. La versión publicada en esta página será la vigente.",
      `Para preguntas, solicitudes o reportes relacionados con estos términos, puedes escribirnos a ${contactEmail}.`,
    ],
  },
]

export default function TermsPage() {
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
                Términos y condiciones
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
                Reglas básicas para usar el directorio, enviar cafeterías,
                reclamar locales, publicar contenido y administrar espacios en
                la plataforma.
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
              <p className="font-medium text-foreground">Resumen</p>
              <p>
                Usa la plataforma con información real, respeta derechos de
                terceros y confirma datos operativos con cada cafetería.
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
                ¿Necesitas reportar información incorrecta o un uso indebido?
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
