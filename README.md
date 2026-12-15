# SAMU Estadísticas

Aplicación web para registrar salidas y consultar estadísticas de Base Marga Marga y Base Satélite Belloto Sur.

## Desarrollo local

Usar Node.js 24 y npm. Copiar .env.example a .env.local y completar VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY con la URL y la clave pública anon del proyecto. Definir ambas variables también en el entorno de compilación del alojamiento. Nunca usar una clave privada o service_role. Ejecutar desde la raíz del proyecto.

~~~sh
npm ci
npm test
npm run dev -- --port 5186
~~~

## Compilación

Ejecutar `npm run build`. La carpeta de publicación es `dist`.

## Servicios externos

El cliente React se conecta al proyecto Supabase configurado en el entorno mediante su clave pública anon. Requiere la función cuentas, las tablas funcionarios y salidas, las políticas de acceso y las funciones SQL ya instaladas en ese proyecto. Este repositorio contiene el cliente web. No incluye una copia de la base de datos ni la implementación del servidor.

Los funcionarios consultan sus propias estadísticas. Los supervisores y administradores también pueden consultar los totales generales. El administrador gestiona cuentas y puede eliminar todas las salidas mediante confirmación.

Usar datos ficticios en las pruebas. No incorporar secretos, informes ni datos de pacientes al repositorio.
