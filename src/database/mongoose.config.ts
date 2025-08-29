import { ConfigService } from '@nestjs/config';

export const getMongooseConfig = (config: ConfigService) => ({
  uri: config.get<string>('MONGO_URI', 'mongodb://localhost:27017/appdb'),
  // you can add options here if needed
});
