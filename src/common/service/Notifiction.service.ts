import { App, initializeApp, cert } from "firebase-admin";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getMessaging } from "firebase-admin/messaging";

class NotificationService {
    private client: App;

    constructor() {
        this.client = initializeApp({
            credential: cert(
             JSON.parse(readFileSync(join(__dirname,"../../config/socil-app-eab5d-firebase-adminsdk-fbsvc-dbe05086a2.json"))as unknown as string)
            )
        });
    }
    async sendNotifcition({token,data}:{token:string,data:{title:string,body:string}}){
        return await getMessaging(this.client).send({
          data,   token
           
        });
    }
    
}
export default new NotificationService();