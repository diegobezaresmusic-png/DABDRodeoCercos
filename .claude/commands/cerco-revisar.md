---
description: Revisa los cambios actuales de Cerco del Rancho (git diff) antes de hacer commit o publicar. Solo lectura.
argument-hint: "[opcional: qué querías lograr con el cambio]"
---

# Revisar cambios del cerco

`$ARGUMENTS` es, opcionalmente, lo que se quería lograr con el cambio. Si viene vacío, usa los mensajes
de los commits recientes (`git log -5 --oneline`) para entender la intención y dilo en tu respuesta.

Delega al agente `cerco-revisor` para que revise `git diff` y `git diff --staged`.

Cuando regrese su veredicto:

- Preséntalo en español simple, sin cambiar su contenido.
- Si es CAMBIOS NECESARIOS, lista qué corregir y **no lo corrijas tú**: pregunta al dueño si quiere que lo haga.
- Si es APROBADO, recuerda que publicar es un paso aparte (`python herramientas/publicar.py`, luego commit y push) y que no se ejecuta desde este comando.
