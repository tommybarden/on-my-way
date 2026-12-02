// Login is checked in app/(secure)/layout.tsx
export default function Layout({children,}: {
    children: React.ReactNode;
}) {
    return (
        <div
            className="dashboard overflow-hidden md:w-screen w-auto px-6 flex flex-col xl:flex-row gap-2 items-start justify-around ">
            {children}
        </div>
    );
}
