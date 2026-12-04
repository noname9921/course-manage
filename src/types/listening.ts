export interface Listening {
  instruction: string,
  title: string,
  passage: string,
  speed: number,
  gender: "male" | "female",
  allowTranscript?: boolean,
  id: string
}

export interface ListeningProps {
  listening: Listening
}