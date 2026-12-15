# Requisitos: Fair Play Kids

Prioridad: **N** = núcleo del reto, **W** = web pública pedida por el equipo, **M** = mejora, **D** = desafío.

## R1. Ficha de la entidad (N)
Como administrador, quiero registrar denominación, NIF y acogida a la Ley 49/2002 para que aparezcan en los certificados.
- R1.1 Existe una única ficha editable desde el panel.
- R1.2 Sin ficha completa no se pueden emitir certificados.

## R2. Alta de donantes (N)
- R2.1 Nombre y apellidos o razón social, NIF/NIE/CIF validado y domicilio fiscal.
- R2.2 Un donante se crea desde el formulario público de donación o desde el panel.
- R2.3 El NIF es único por donante.

## R3. Donaciones en dinero (N)
- R3.1 Cada donación guarda fecha, importe (céntimos, > 0), forma de pago y estado (`PENDING`, `COMPLETED`, `FAILED`, `REFUNDED`).
- R3.2 Formas de pago: transferencia bancaria, Bizum, Google Pay, Apple Pay.
- R3.3 Transferencia: se muestra IBAN y un concepto único. La donación queda `PENDING` hasta que el administrador la confirma.
- R3.4 Bizum, Google Pay y Apple Pay pasan por un proveedor de pago externo. Un webhook firmado marca `COMPLETED`.
- R3.5 La donación puede ser puntual o periódica (M).

## R4. Certificado individual (N)
- R4.1 Solo para donaciones `COMPLETED`.
- R4.2 Contenido del art. 24 Ley 49/2002: NIF y datos del donante y de la entidad, mención de entidad beneficiaria del mecenazgo, fecha e importe, carácter irrevocable.
- R4.3 Versión imprimible (CSS print) y numeración única correlativa.
- R4.4 Un código de verificación permite comprobar la autenticidad en una URL pública sin mostrar datos personales completos.

## R5. Mejoras (M)
- R5.1 Certificado anual por donante y ejercicio.
- R5.2 Exportación a PDF.
- R5.3 Histórico de donaciones por donante.

## R6. Desafío (D)
- R6.1 Simulador de deducción IRPF y detección de donantes recurrentes.
- R6.2 Exportación de datos para el modelo 182.

## R7. Voluntariado (W)
- R7.1 Formulario: nombre, email, teléfono opcional, deporte, localidad, disponibilidad, experiencia y consentimiento.
- R7.2 Se guarda en base de datos con estado `NEW`.

## R8. Formulario de contacto (W)
- R8.1 Nombre, email, asunto, mensaje y consentimiento. Guardado en base de datos y aviso por email al equipo.
- R8.2 Protección anti-spam (honeypot y límite de peticiones por IP).

## R9. Apoyo a equipos (W)
- R9.1 Página informativa de proyectos y de cómo solicitar ayuda.
- R9.2 Formulario de solicitud de ayuda de un equipo (nombre, deporte, localidad, necesidad, importe orientativo).

## R10. Idioma por región (W)
- R10.1 El idioma inicial se decide por país/región de la petición (cabecera `x-vercel-ip-country` o equivalente, con `Accept-Language` como apoyo). Si no se puede determinar, español.
- R10.2 Idiomas: es, ca, eu, gl, en.
- R10.3 El usuario puede cambiarlo y se recuerda en una cookie funcional.

## R11. Legal y cookies (W)
- R11.1 Páginas de aviso legal, política de privacidad y política de cookies, enlazadas en todas las páginas.
- R11.2 Banner de cookies con aceptar, rechazar y configurar. Sin cookies no esenciales antes del consentimiento.
- R11.3 Casilla de consentimiento sin marcar en cada formulario y registro de versión aceptada.
- R11.4 Los textos indican que son orientativos.

## R12. Derechos del donante (M)
- R12.1 Solicitud de acceso, exportación y supresión de datos propios.

## R13. Panel de administración (W)
- R13.1 Acceso con usuario y contraseña cifrada.
- R13.2 Listados de donantes, donaciones, voluntarios, contactos y solicitudes, con datos personales parcialmente ocultos.
- R13.3 Confirmar transferencias y emitir certificados.

## R14. Accesibilidad y responsive (N)
- Ver `.kiro/steering/accessibility.md`. Aplica a todas las pantallas.

## R15. Datos sintéticos (N)
- Script de seed con datos ficticios y NIF de prueba claramente falsos.

## R16. Modelo 182 por donación (D)
- R16.1 Al registrar una donación se piden los datos que exige el modelo 182: nombre, primer y segundo apellido (personas), DNI/NIE o CIF validado y provincia del domicilio fiscal.
- R16.2 Con una donación `COMPLETED` la página de estado muestra el registro del modelo 182 del ejercicio y permite descargar el fichero (registros de 250 caracteres, diseño AEAT ejercicio 2025).
- R16.3 El administrador descarga el fichero del ejercicio con todos los donantes.
- R16.4 Porcentaje de deducción: personas 80 % hasta 250 €, 40 % por encima (45 % si recurrentes); empresas 40 % (50 % si recurrentes). Los importes del año se agregan por donante.
## R17. Destino de las donaciones y transparencia (W)
- R17.1 El donante elige el destino (general, prótesis deportivas, talleres, material, desplazamientos, cuotas).
- R17.2 Página de transparencia con gráficas (por mes y por destino) y mapa por comunidad, con alternativa en tabla. Datos ficticios señalados como tales.
## R18. Talleres inclusivos (W)
- R18.1 Listado de talleres (discapacidad física, síndrome de Down, TDAH, epilepsia, prótesis) e inscripción por una persona adulta responsable.
## R19. Fundaciones colaboradoras (W)
- R19.1 Página con los contactos de las fundaciones a las que apoyamos (datos ficticios en la demo).
- R19.2 Casilla opcional y sin marcar para aceptar compartir los datos de contacto con ellas. Se registra el consentimiento.
## R20. Voluntariado con titulación (W)
- R20.1 Solo mayores de 18 años (validado en servidor), con DNI/NIE, titulación y declaraciones de edad, titulación y compromiso de aportar el certificado del Registro Central de Delincuentes Sexuales.
## R21. Modos de accesibilidad (N)
- R21.1 Panel con modos epilepsia (sin animaciones ni destellos), TDAH (menos distracciones), lectura fácil (síndrome de Down), alto contraste y texto grande, y lectura en voz alta con la voz del navegador.
- R21.2 Las preferencias se guardan solo en el navegador y se aplican antes del primer pintado.
## R22. Identidad visual (W)
- R22.1 Logotipo y paleta (morado y verde azulado) de Fair Play Kids; diseño responsive desde 320 px.
