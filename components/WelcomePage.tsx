import React from 'react';

interface WelcomePageProps {
  onStart: () => void;
}

const WelcomePage: React.FC<WelcomePageProps> = ({ onStart }) => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-gray-950 p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-100 via-white to-teal-100 dark:from-gray-900 dark:via-gray-950 dark:to-indigo-950/30"></div>
      <div className="text-center max-w-2xl mx-auto relative z-10">
        <h1 className="text-4xl sm:text-6xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-teal-500 tracking-tight">
          Calcolo Serramenti in Legno
        </h1>
        <p className="mt-6 text-lg text-slate-600 dark:text-gray-400 max-w-lg mx-auto">
          Lo strumento professionale per calcolare con precisione le misure di taglio per la costruzione di serramenti in legno.
        </p>
        <div className="mt-12">
          <button
            onClick={onStart}
            className="inline-flex items-center justify-center gap-3 rounded-full bg-indigo-600 py-4 px-10 text-base font-semibold text-white shadow-lg shadow-indigo-500/20 transition-all duration-300 hover:bg-indigo-700 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-gray-950"
          >
            Inizia a Calcolare
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default WelcomePage;
