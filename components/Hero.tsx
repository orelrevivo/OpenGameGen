import ChatInput from './ChatInput';
import styles from './Hero.module.css';

export default function Hero() {
  return (
    <section className={styles.hero}>
      <div className={`${styles.content} animate-fade-in`}>
        <h1 className={styles.title}>
          Meet the AI that's going to change<br />
          everything you know
        </h1>
        <ChatInput />
      </div>
    </section>
  );
}
