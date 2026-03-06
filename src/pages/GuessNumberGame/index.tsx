import { Button, Card, InputNumber, List, Space, Tag, Typography, message } from 'antd';
import { useMemo, useState } from 'react';

type GuessRecord = {
	guess: number;
	result: 'low' | 'high' | 'correct';
};

const MAX_ATTEMPTS = 10;

const generateRandomNumber = () => Math.floor(Math.random() * 100) + 1;

const GuessNumberGame = () => {
	const [targetNumber, setTargetNumber] = useState<number>(generateRandomNumber());
	const [guess, setGuess] = useState<number | undefined>(undefined);
	const [remainingAttempts, setRemainingAttempts] = useState<number>(MAX_ATTEMPTS);
	const [feedback, setFeedback] = useState<string>('Hãy nhập số bạn đoán từ 1 đến 100');
	const [history, setHistory] = useState<GuessRecord[]>([]);
	const [isFinished, setIsFinished] = useState<boolean>(false);

	const gameStatus = useMemo(() => {
		if (!isFinished) {
			return <Tag color='processing'>Đang chơi</Tag>;
		}

		const won = history.some((item) => item.result === 'correct');
		return won ? <Tag color='success'>Thắng</Tag> : <Tag color='error'>Thua</Tag>;
	}, [isFinished, history]);

	const resetGame = () => {
		setTargetNumber(generateRandomNumber());
		setGuess(undefined);
		setRemainingAttempts(MAX_ATTEMPTS);
		setFeedback('Hãy nhập số bạn đoán từ 1 đến 100');
		setHistory([]);
		setIsFinished(false);
	};

	const submitGuess = () => {
		if (isFinished) {
			message.info('Ván chơi đã kết thúc, hãy chơi lại');
			return;
		}

		if (!Number.isInteger(guess) || (guess as number) < 1 || (guess as number) > 100) {
			message.warning('Vui lòng nhập số nguyên trong khoảng 1-100');
			return;
		}

		const currentGuess = guess as number;
		let result: GuessRecord['result'] = 'correct';
		let nextFeedback = '';

		if (currentGuess < targetNumber) {
			result = 'low';
			nextFeedback = 'Bạn đoán quá thấp!';
		} else if (currentGuess > targetNumber) {
			result = 'high';
			nextFeedback = 'Bạn đoán quá cao!';
		} else {
			nextFeedback = 'Chúc mừng! Bạn đã đoán đúng!';
		}

		setHistory((prev) => [...prev, { guess: currentGuess, result }]);
		setGuess(undefined);

		if (result === 'correct') {
			setFeedback(nextFeedback);
			setIsFinished(true);
			return;
		}

		setRemainingAttempts((prev) => {
			const nextValue = prev - 1;
			if (nextValue <= 0) {
				setFeedback(`Bạn đã hết lượt! Số đúng là ${targetNumber}.`);
				setIsFinished(true);
				return 0;
			}

			setFeedback(nextFeedback);
			return nextValue;
		});
	};

	const getResultText = (result: GuessRecord['result']) => {
		if (result === 'low') {
			return 'Quá thấp';
		}
		if (result === 'high') {
			return 'Quá cao';
		}
		return 'Chính xác';
	};

	const getResultColor = (result: GuessRecord['result']) => {
		if (result === 'low') {
			return 'blue';
		}
		if (result === 'high') {
			return 'orange';
		}
		return 'green';
	};

	return (
		<Card title='Bài 1 - Trò chơi đoán số' bordered>
			<Space direction='vertical' size={16} style={{ width: '100%' }}>
				<Space style={{ width: '100%', justifyContent: 'space-between' }}>
					<Typography.Text>
						Số lượt còn lại: <b>{remainingAttempts}</b>
					</Typography.Text>
					{gameStatus}
				</Space>

				<Typography.Text>{feedback}</Typography.Text>

				<Space wrap>
					<InputNumber
						value={guess}
						onChange={(value) => setGuess(value as number | undefined)}
						placeholder='Nhập số từ 1 đến 100'
						min={1}
						max={100}
						precision={0}
					/>
					<Button type='primary' onClick={submitGuess} disabled={isFinished}>
						Đoán
					</Button>
					<Button onClick={resetGame}>Chơi lại</Button>
				</Space>

				<List
					header='Lịch sử đoán'
					dataSource={history}
					locale={{ emptyText: 'Chưa có lượt đoán nào' }}
					renderItem={(item, index) => (
						<List.Item>
							<Space>
								<span>Lượt {index + 1}:</span>
								<b>{item.guess}</b>
								<Tag color={getResultColor(item.result)}>{getResultText(item.result)}</Tag>
							</Space>
						</List.Item>
					)}
				/>
			</Space>
		</Card>
	);
};

export default GuessNumberGame;