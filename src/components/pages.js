
const BuildPage = (index, text) => (
  <>  
    <h3>Страница {index}</h3>
    <div>
        Страница {index}. { text }
    </div>
  </>
);

export const PageOne = () => BuildPage(1, "Первая");
export const PageTwo = () => BuildPage(2, "Вторая");