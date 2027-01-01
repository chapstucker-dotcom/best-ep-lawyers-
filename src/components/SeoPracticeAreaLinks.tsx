import { Link } from "react-router-dom";
import { ArrowRight, Scale } from "lucide-react";

const priorityLinks = [
  ["Criminal Defense Lawyers", "/el-paso-criminal-defense-lawyers"],
  ["Personal Injury Lawyers", "/el-paso-personal-injury-lawyers"],
  ["Car Accident Lawyers", "/el-paso-car-accident-lawyers"],
  ["Truck Accident Lawyers", "/el-paso-truck-accident-lawyers"],
  ["Wrongful Death Lawyers", "/el-paso-wrongful-death-lawyers"],
  ["Motorcycle Accident Lawyers", "/el-paso-motorcycle-accident-lawyers"],
  ["Family Lawyers", "/el-paso-family-lawyers"],
  ["Divorce Lawyers", "/el-paso-divorce-lawyers"],
  ["Immigration Lawyers", "/el-paso-immigration-lawyers"],
  ["DWI Lawyers", "/el-paso-dwi-lawyers"],
  ["Traffic Ticket Lawyers", "/el-paso-traffic-ticket-lawyers"],
  ["Civil Litigation Lawyers", "/el-paso-civil-litigation-lawyers"],
  ["Slip and Fall Lawyers", "/el-paso-slip-and-fall-lawyers"],
  ["Probation Violation Lawyers", "/el-paso-probation-violation-lawyers"],
  ["Employment Lawyers", "/el-paso-employment-lawyers/"],
  ["Estate Planning Lawyers", "/el-paso-estate-planning-lawyers/"],
  ["Business Lawyers", "/el-paso-business-lawyers/"],
  ["Real Estate Lawyers", "/el-paso-real-estate-lawyers/"],
] as const;

const spanishLinks = [
  ["Accidentes de auto", "/es/abogados-de-accidentes-de-auto-el-paso/"],
  ["Inmigración", "/es/abogados-de-inmigracion-el-paso/"],
  ["Defensa penal", "/es/abogados-de-defensa-penal-el-paso/"],
  ["Derecho familiar", "/es/abogados-de-derecho-familiar-el-paso/"],
  ["Derecho laboral", "/es/abogados-de-derecho-laboral-el-paso/"],
] as const;

export default function SeoPracticeAreaLinks() {
  return (
    <section className="border-y border-slate-200 bg-white py-16" aria-labelledby="popular-legal-searches">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#021B45] text-[#D4A62A]">
            <Scale className="h-6 w-6" />
          </div>
          <p className="mt-5 text-sm font-bold uppercase tracking-[0.18em] text-[#9A7212]">El Paso Legal Services</p>
          <h2 id="popular-legal-searches" className="mt-2 text-3xl font-bold text-[#021B45] sm:text-4xl">
            Find El Paso lawyers by the legal help you need
          </h2>
          <p className="mt-4 text-lg leading-8 text-slate-600">
            Explore local legal information, compare participating El Paso attorneys by practice area and learn what to consider when seeking legal assistance.
          </p>
        </div>

        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {priorityLinks.map(([label, path]) => (
            <Link
              key={path}
              to={path}
              className="group flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 font-semibold text-[#021B45] transition hover:-translate-y-0.5 hover:border-[#D4A62A] hover:bg-[#FFF9E8] hover:shadow-sm"
            >
              <span>{label} in El Paso</span>
              <ArrowRight className="h-4 w-4 shrink-0 transition group-hover:translate-x-1" />
            </Link>
          ))}
        </div>

        <div
          id="homepage-spanish-legal-resources"
          lang="es"
          className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-6"
        >
          <h3 className="text-xl font-bold text-[#021B45]">
            Información legal en español
          </h3>
          <p className="mt-2 text-slate-600">
            Conozca sus opciones legales y encuentre abogados en El Paso, Texas.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {spanishLinks.map(([label, path]) => (
              <Link
                key={path}
                to={path}
                hrefLang="es-US"
                reloadDocument
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-semibold text-[#021B45] hover:border-[#D4A62A]"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
