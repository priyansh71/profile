import { Head, Html, Main, NextScript } from "next/document";

export default function Document() {
   return (
      <Html lang="en">
         <Head>
            <meta name="profile" content="Portfolio Website" />
            <meta name="keywords" content="Priyansh Vyas NextJS Porfile" />
            <meta name="author" content="Priyansh Vyas" />
            <link rel="icon" href="/favicon.ico" />
         </Head>
         <body>
            <Main />
            <NextScript />
         </body>
      </Html>
   );
}
