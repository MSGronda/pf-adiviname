import Environment from './environment/environment'
import appInstance from "./app";

appInstance.getApp().listen(Environment.port, () => {
    console.log(`Server is running at http://localhost:${Environment.port}`);
});