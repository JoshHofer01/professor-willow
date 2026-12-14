import React from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/shadcn/dialog";
import Image from "next/image";
import { weServTransformURL } from "@/utils/weServTransform";

const PokemonPopout = ({
  children,
  pokemonName,
  regularImage,
  shinyImage,
}: {
  children: React.ReactNode;
  pokemonName: string;
  regularImage?: string;
  shinyImage?: string;
}) => {
  return (
    <Dialog>
      <DialogTrigger asChild className="hover:cursor-pointer">
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-xs sm:max-w-fit" aria-describedby={undefined}>
        <div className="flex flex-col justify-center">
          {/* Image */}
          {regularImage && (
            <Image
              src={
                regularImage
                  ? weServTransformURL(regularImage, "eventCardImage")
                  : "/QuestionMark.png"
              }
              width={300}
              height={300}
              alt={pokemonName}
              className="object-scale-down justify-center max-h-56 max-w-64"
            />
          )}
          {regularImage && shinyImage && (<hr className="my-4" />)}
          {/* Shiny Image */}
          {shinyImage && (
            <Image
              src={
                shinyImage
                  ? weServTransformURL(shinyImage, "eventCardImage")
                  : "/QuestionMark.png"
              }
              width={300}
              height={300}
              alt={pokemonName}
              className="object-scale-down justify-center max-h-56 max-w-64"
            />
          )}

          <DialogTitle className="text-2xl sm:text-xl font-bold text-center mt-2">
            {pokemonName}
          </DialogTitle>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PokemonPopout;

interface PopoutForm {
  label: string;
  image: string;
  shinyImage?: string;
}

/** A popout listing forms (e.g. Mega X and Mega Y), each regular beside shiny. */
export function FormsPopout({
  children,
  title,
  forms,
}: {
  children: React.ReactNode;
  title: string;
  forms: PopoutForm[];
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-lg" aria-describedby={undefined}>
        <DialogTitle className="text-2xl sm:text-xl font-bold text-center">{title}</DialogTitle>
        <div className="flex flex-col gap-6">
          {forms.map((form) => (
            <section key={form.label} className="flex flex-col items-center gap-2">
              {forms.length > 1 && <h3 className="font-semibold">{form.label}</h3>}
              <div className="grid grid-cols-2 gap-4">
                {[
                  { kind: "Regular", src: form.image },
                  { kind: "Shiny", src: form.shinyImage },
                ]
                  .filter((variant): variant is { kind: string; src: string } => Boolean(variant.src))
                  .map((variant) => (
                    <figure key={variant.kind} className="flex flex-col items-center gap-1">
                      <Image
                        src={weServTransformURL(variant.src, "eventCardImage")}
                        width={300}
                        height={300}
                        alt={`${variant.kind === "Shiny" ? "Shiny " : ""}${form.label}`}
                        className="object-scale-down size-32 sm:size-40"
                      />
                      <figcaption className="text-xs text-muted-foreground">{variant.kind}</figcaption>
                    </figure>
                  ))}
              </div>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
